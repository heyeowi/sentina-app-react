import { useState } from 'react';
import { Switch, Text, TouchableOpacity, View } from 'react-native';
import BorrowDialog from '../components/BorrowDialog';
import ReturnDialog from '../components/ReturnDialog';
import { Btn, C, Card, Chips, Field, Label, Page, Sheet, Tag, roleTheme, statusColor } from '../components/ui';
import WaiverDialog from '../components/WaiverDialog';
import { useApp } from '../context/AppContext';
import { flagReturn, permitBorrow, settlePayment, verifyReturn } from '../lib/actions';
import {
  CONDITIONS, MAX_OVERALL, MAX_PER_ITEM,
  activeUnits,
  conditionDisplay, formatShortDate, initials,
  isBrokenText, isDelinquent, labHours, notifIsForUser, recordMatchesFaculty,
  remainingOverall, remainingToReturn,
} from '../lib/rules';

function Metric({ label, value, color = C.pink, sub }) {
  return (
    <View style={{ flex: 1, minWidth: 130, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14, margin: 4 }}>
      <Text style={{ fontSize: 22, fontWeight: '800', color }}>{value}</Text>
      <Text style={{ fontSize: 12, fontWeight: '700', color: '#111827', marginTop: 2 }}>{label}</Text>
      {sub ? <Text style={{ fontSize: 11, color: C.grey, marginTop: 2 }}>{sub}</Text> : null}
    </View>
  );
}

function LoanCard({ r, children, showBorrower }) {
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ flex: 1, fontWeight: '800', fontSize: 14 }}>{r.quantity}x {r.equipmentName} ({r.modelCode})</Text>
        <Tag text={r.status} color={statusColor(r.status)} />
      </View>
      {showBorrower && <Text style={{ fontSize: 12.5, marginTop: 4 }}>Borrower: {r.borrowerName} ({r.borrowerId})</Text>}
      <Text style={{ fontSize: 12, color: C.grey, marginTop: 4 }}>
        {r.requestMode} • {formatShortDate(r.borrowDate)} → Due {formatShortDate(r.dueDate)}
        {isDelinquent(r) ? '  ⚠ OVERDUE' : ''}
      </Text>
      <Text style={{ fontSize: 12, color: C.grey, marginTop: 2 }}>Condition: {conditionDisplay(r)}</Text>
      {r.waiverStatus !== 'Not Required' && <Text style={{ fontSize: 12, color: C.grey, marginTop: 2 }}>Waiver: {r.waiverStatus}</Text>}
      {r.techNote ? <Text style={{ fontSize: 12, color: C.orange, marginTop: 2 }}>Lab Tech note: {r.techNote}</Text> : null}
      {children ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>{children}</View> : null}
    </Card>
  );
}

const Section = ({ title, count, children }) => (
  <View style={{ marginTop: 8 }}>
    <Text style={{ fontSize: 15, fontWeight: '800', color: '#111827', marginBottom: 8 }}>{title}{count != null ? ` (${count})` : ''}</Text>
    {children}
  </View>
);
const Empty = ({ text }) => <Text style={{ color: C.grey, marginBottom: 12, fontSize: 13 }}>{text}</Text>;

export default function DashboardScreen({ nav }) {
  const { user, data, run, signOut, refresh } = useApp();
  const [borrowOpen, setBorrowOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [memberTab, setMemberTab] = useState('Students');
  const [reqTab, setReqTab] = useState('Requests');
  const [waiver, setWaiver] = useState(null);
  const [inspect, setInspect] = useState(null);
  const [inspCond, setInspCond] = useState('Good / Intact');
  const [inspNote, setInspNote] = useState('');

  // Local UI preference toggles for the Settings modal
  const [alertsOn, setAlertsOn] = useState(true);
  const [compactCards, setCompactCards] = useState(false);
  const [condNotifs, setCondNotifs] = useState(true);

  const isTech = user.role === 'Lab Technician';
  const isFaculty = user.role === 'Faculty';
  const theme = roleTheme(user.role, user.labName);
  const unread = data.notifications.filter((n) => notifIsForUser(n, user) && !n.isRead).length;

  const mine = data.borrows.filter((r) => r.borrowerId.toLowerCase() === user.userId.toLowerCase());
  const myActive = mine.filter((r) => remainingToReturn(r) > 0 && r.status !== 'Waiver Declined' && r.status !== 'Returned');
  const myDue = mine.filter((r) => remainingToReturn(r) > 0 && !['Returned', 'Waiver Declined'].includes(r.status));
  const myHistory = mine.filter((r) => r.status === 'Returned' || remainingToReturn(r) === 0);
  const myOverdue = mine.filter(isDelinquent).length;

  const pendingWaivers = isFaculty ? data.borrows.filter((r) => r.waiverStatus === 'Pending Prof Waiver' && recordMatchesFaculty(r, user)) : [];
  const paymentWaivers = isFaculty ? data.borrows.filter((r) => r.paymentWaiverStatus && r.paymentWaiverStatus !== 'None' && recordMatchesFaculty(r, user)) : [];

  const awaitingPermit = data.borrows.filter((r) =>
    !r.labPermitted && ['Not Required', 'Approved'].includes(r.waiverStatus) &&
    !['Returned', 'Waiver Declined', 'On Hold', 'Requires payment'].includes(r.status));
  const onHold = data.borrows.filter((r) => r.status === 'On Hold');
  const needsPayment = data.borrows.filter((r) => r.status === 'Requires payment');
  const activeLoans = data.borrows.filter((r) => r.labPermitted && remainingToReturn(r) > 0 && !['On Hold', 'Returned'].includes(r.status));
  const delinquent = data.borrows.filter(isDelinquent);

  const totalEqTypes = data.equipment.length;
  const totalUnits = data.equipment.reduce((s, e) => s + (e.totalStock || 0), 0);
  const readyUnits = data.equipment.reduce((s, e) => s + (e.availableStock || 0), 0);
  const brokenUnits = data.equipment.reduce((s, e) => s + (e.brokenStock || 0), 0);
  const usedUnits = activeUnits(data.borrows, user.userId);
  const leftUnits = remainingOverall(data.borrows, user.userId);
  const quotaPct = Math.min(100, Math.round((usedUnits / MAX_OVERALL) * 100));

  const openInspect = (r) => { setInspect(r); setInspCond('Good / Intact'); setInspNote(''); };
  const doInspect = async () => {
    const r = inspect;
    const fn = isBrokenText(inspCond)
      ? () => flagReturn({ tech: user, rec: r, inspected: inspCond, note: inspNote.trim() })
      : () => verifyReturn({ tech: user, rec: r, condition: inspCond, note: inspNote.trim() });
    const ok = await run(fn, isBrokenText(inspCond) ? 'Flagged as Requires payment.' : `Verified return for ${r.equipmentName}.`);
    if (ok) setInspect(null);
  };

  const students = data.profiles.filter((p) => p.role === 'Student');
  const teachers = data.profiles.filter((p) => p.role === 'Faculty');

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      {/* Top navigation bar matching Flutter's header strip */}
      <View style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10,
        borderBottomWidth: 1, borderBottomColor: C.line,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
            <Text style={{ color: '#fff', fontWeight: '800' }}>⚗</Text>
          </View>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontWeight: '900', fontSize: 14, color: '#111827', marginRight: 6 }}>SENTINA</Text>
              <Tag text={user.role.toUpperCase()} color={theme.primary} bg={theme.badgeBg} />
            </View>
            <Text style={{ fontSize: 11, color: C.grey }}>{user.labName} • {isTech ? 'Lab Technician Control' : isFaculty ? 'Faculty Workspace' : 'Student Hub'}</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Btn small title="Equipment" color={theme.primary} onPress={() => nav.push('Catalog')} style={{ marginRight: 6 }} />
          {!isTech && (
            <Btn small title="Return" color={C.teal} onPress={() => setReturnOpen(true)} style={{ marginRight: 6 }} />
          )}
          {isTech && (
            <>
              <Btn small kind="outline" color={theme.primary} title="Members" onPress={() => setMembersOpen(true)} style={{ marginRight: 6 }} />
              <Btn small kind="outline" color={theme.primary} title="Audit & Delinquency" onPress={() => nav.push('Audit')} style={{ marginRight: 6 }} />
            </>
          )}
          <TouchableOpacity onPress={() => nav.push('Notifications')} style={{ paddingHorizontal: 6 }}>
            <Text style={{ fontSize: 18 }}>🔔{unread > 0 ? <Text style={{ fontSize: 11, color: C.red, fontWeight: '800' }}> {unread}</Text> : null}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setSettingsOpen(true)} style={{ paddingHorizontal: 6 }}>
            <Text style={{ fontSize: 18 }}>⚙</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setSettingsOpen(true)} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: theme.soft, alignItems: 'center', justifyContent: 'center', marginLeft: 4 }}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: theme.badgeText }}>{initials(user.fullName)}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Page bg={theme.bg}>
        {/* Hero Banner */}
        <View style={{ backgroundColor: theme.primary, borderRadius: 18, padding: 18, marginBottom: 14 }}>
          <View style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, marginBottom: 8 }}>
            <Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 }}>
              {isTech ? `LAB TECH OPERATIONS • ${user.labName.toUpperCase()} • ${labHours(user.labName)}`
                : isFaculty ? `FACULTY PORTAL • ${user.labName} • AUTHORIZATION & CLASS HUB`
                : `STUDENT PORTAL • ${user.labName} • ${labHours(user.labName)}`}
            </Text>
          </View>

          <Text style={{ color: '#fff', fontSize: 21, fontWeight: '900' }}>
            {isTech ? `${user.fullName} — Lab Operations Console`
              : isFaculty ? `${user.fullName} — Faculty Desk`
              : `Hi ${user.fullName}, Ready for Lab?`}
          </Text>

          <Text style={{ color: 'rgba(255,255,255,0.88)', fontSize: 12, marginTop: 5 }}>
            {isTech
              ? `Units: ${readyUnits}/${totalUnits} (${totalEqTypes}/${totalEqTypes} types) • Permit: ${awaitingPermit.length} • On Hold: ${onHold.length} • Overdue: ${delinquent.length}`
              : isFaculty
                ? `Dept: ${user.department || 'General'} • Quota: ${usedUnits}/${MAX_OVERALL} total (Max ${MAX_PER_ITEM}/item) • Payment Waivers: ${paymentWaivers.length}`
                : `ID: ${user.userId} • Section: ${user.department || 'General'} • Quota: ${usedUnits}/${MAX_OVERALL} (${leftUnits} left) • Max ${MAX_PER_ITEM}/item • Up to ${isFaculty ? 14 : 5} days`}
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
            {!isTech && (
              <Btn
                small
                title={isFaculty ? 'Borrow Waiver / Request' : '+ Borrow / Reserve'}
                color="#fff"
                textStyle={{ color: theme.dark }}
                onPress={() => setBorrowOpen(true)}
                style={{ marginRight: 8 }}
              />
            )}
            {isTech && (
              <>
                <Btn small title="Browse Equipment" color="#fff" textStyle={{ color: theme.dark }} onPress={() => nav.push('Catalog')} style={{ marginRight: 8 }} />
                <Btn small kind="outline" color="#fff" title="Members" onPress={() => setMembersOpen(true)} style={{ backgroundColor: 'rgba(255,255,255,0.12)' }} />
              </>
            )}
          </View>
        </View>

        {/* STUDENT VIEW */}
        {!isTech && !isFaculty && (
          <>
            {/* Borrowing Quota Progress Card */}
            <Card style={{ padding: compactCards ? 12 : 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontWeight: '800', fontSize: 14 }}>My Borrowing Quota (Max {MAX_PER_ITEM}/Item • Max {MAX_OVERALL} Total)</Text>
                <TouchableOpacity onPress={refresh}><Text style={{ fontSize: 12, color: theme.primary, fontWeight: '700' }}>↻ Refresh</Text></TouchableOpacity>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 8 }}>
                <Text style={{ fontSize: 22, fontWeight: '900', color: theme.primary }}>{usedUnits} / {MAX_OVERALL}</Text>
                <Text style={{ fontSize: 12, color: C.grey, marginLeft: 10 }}>{leftUnits} units remaining across all equipment</Text>
              </View>
              <View style={{ height: 7, backgroundColor: '#FCE4EC', borderRadius: 6, marginTop: 8, overflow: 'hidden' }}>
                <View style={{ width: `${quotaPct}%`, height: '100%', backgroundColor: theme.primary }} />
              </View>
              <Text style={{ fontSize: 11.5, color: C.grey, marginTop: 8 }}>
                Lab equipment ready: {totalEqTypes}/{totalEqTypes} types ({readyUnits}/{totalUnits} units) • Broken qty: {brokenUnits}
              </Text>
            </Card>

            {/* Quick Summary Counters */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, marginBottom: 8 }}>
              <Metric label="My Borrowed Units" value={`${usedUnits} / ${MAX_OVERALL}`} color={theme.primary} sub={`Max ${MAX_PER_ITEM} per item`} />
              <Metric label="My Active & Reserved" value={`${myActive.length} / ${myActive.length}`} color="#111827" sub={`Overdue: ${myOverdue}`} />
              <Metric label="Lab Ready Units" value={`${readyUnits} / ${totalUnits}`} color={C.green} sub={`Broken/Damaged qty: ${brokenUnits}`} />
              <Metric label="Max Loan Window" value="5 days" color={theme.primary} sub="Urgent or Reserved" />
            </View>

            {/* Student Guide & Payment Waiver Steps */}
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <Text style={{ fontWeight: '800', fontSize: 14, marginRight: 8 }}>Student Guide & Payment Waiver Steps</Text>
                <Tag text="Student Guide" color={theme.primary} bg={theme.badgeBg} />
              </View>
              <Text style={{ fontSize: 12.5, color: '#374151', marginBottom: 4 }}>• Pick Urgent for right-now borrowing or Reserved with a calendar date (Max {MAX_PER_ITEM}/item, {MAX_OVERALL} total).</Text>
              <Text style={{ fontSize: 12.5, color: '#374151', marginBottom: 4 }}>• If an item shows "Requires payment", coordinate with your professor and Lab Technician to settle or waive.</Text>
              <Text style={{ fontSize: 12.5, color: '#374151' }}>• Once acknowledged, your Lab Technician updates the status and closes or releases your record.</Text>
            </Card>

            {/* My Request & Due Updates */}
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <Text style={{ fontWeight: '800', fontSize: 14 }}>My Request & Due Updates</Text>
                <Tag text={`${mine.length} items`} color={theme.primary} bg={theme.badgeBg} />
              </View>
              <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.line, marginBottom: 10 }}>
                <TouchableOpacity onPress={() => setReqTab('Requests')} style={{ paddingBottom: 8, marginRight: 18, borderBottomWidth: reqTab === 'Requests' ? 2 : 0, borderBottomColor: theme.primary }}>
                  <Text style={{ fontWeight: '700', fontSize: 13, color: reqTab === 'Requests' ? theme.primary : C.grey }}>Your Requests ({mine.length})</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setReqTab('Due')} style={{ paddingBottom: 8, borderBottomWidth: reqTab === 'Due' ? 2 : 0, borderBottomColor: theme.primary }}>
                  <Text style={{ fontWeight: '700', fontSize: 13, color: reqTab === 'Due' ? theme.primary : C.grey }}>Your Due Items ({myDue.length})</Text>
                </TouchableOpacity>
              </View>
              {(reqTab === 'Requests' ? mine : myDue).length === 0 ? (
                <Empty text={reqTab === 'Requests' ? 'No request updates yet.' : 'No due items right now.'} />
              ) : (
                (reqTab === 'Requests' ? mine : myDue).map((r) => (
                  <LoanCard key={r.id} r={r}>
                    {r.status === 'Requires payment' && <Text style={{ color: C.red, fontSize: 12.5, fontWeight: '700' }}>Payment required — see the Lab Technician.</Text>}
                    {r.labPermitted && remainingToReturn(r) > 0 && !['On Hold', 'Returned'].includes(r.status) && (
                      <Btn small title="Return this" color={C.teal} onPress={() => setReturnOpen(true)} />
                    )}
                  </LoanCard>
                ))
              )}
            </Card>

            {/* Active & History Sections */}
            <Section title="My Active Borrowed & Reserved Items" count={myActive.length}>
              {myActive.length === 0 && <Empty text="No active borrowed or reserved items." />}
              {myActive.map((r) => <LoanCard key={r.id} r={r} />)}
            </Section>

            <Section title="Lab Taken & Borrowing History" count={myHistory.length}>
              {myHistory.length === 0 && <Empty text="No borrowing records yet." />}
              {myHistory.map((r) => <LoanCard key={r.id} r={r} />)}
            </Section>
          </>
        )}

        {/* FACULTY VIEW */}
        {isFaculty && (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, marginBottom: 8 }}>
              <Metric label="Pending Waivers" value={pendingWaivers.length} color={theme.primary} sub="Needs approval" />
              <Metric label="Payment Waivers" value={paymentWaivers.length} color={theme.primary} sub="Acknowledge & Confirm" />
              <Metric label="Students Under Me" value={pendingWaivers.length} color="#111827" sub={`${myOverdue} overdue`} />
              <Metric label="Faculty Quota" value={`${usedUnits} / ${MAX_OVERALL}`} color={theme.primary} sub={`Max ${MAX_PER_ITEM}/item • 14d max`} />
            </View>

            <Section title="Waivers waiting for you" count={pendingWaivers.length}>
              {pendingWaivers.length === 0 && <Empty text="No student waivers pending." />}
              {pendingWaivers.map((r) => (
                <LoanCard key={r.id} r={r} showBorrower>
                  <Btn small title="Review Waiver" color={theme.primary} onPress={() => setWaiver(r)} />
                </LoanCard>
              ))}
            </Section>

            <Section title="My requests & loans" count={mine.length}>
              {mine.length === 0 && <Empty text="No faculty borrowing records yet." />}
              {mine.map((r) => <LoanCard key={r.id} r={r} />)}
            </Section>
          </>
        )}

        {/* LAB TECHNICIAN VIEW */}
        {isTech && (
          <>
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontWeight: '800', fontSize: 14 }}>Lab Total Units Availability</Text>
                <Tag text={`${totalEqTypes}/${totalEqTypes} equipment types ready (100% units)`} color={theme.primary} bg={theme.badgeBg} />
              </View>
              <Text style={{ fontSize: 22, fontWeight: '900', color: theme.primary, marginTop: 8 }}>{readyUnits} / {totalUnits}</Text>
              <Text style={{ fontSize: 12, color: C.grey, marginTop: 4 }}>
                Broken/Damaged qty: {brokenUnits} • On hold/Check: {onHold.length} • Confirmed Waivers: 0
              </Text>
            </Card>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, marginBottom: 8 }}>
              <Metric label="Total Units" value={`${readyUnits} / ${totalUnits}`} color={theme.primary} sub={`${totalEqTypes}/10 types ready`} />
              <Metric label="Permit Queue" value={awaitingPermit.length} color={C.orange} sub={`${activeLoans.length} active out`} />
              <Metric label="Confirmed Waivers" value={0} color={theme.primary} sub="Ready for status update" />
              <Metric label="On Hold / Broken" value={`${onHold.length} / ${brokenUnits}`} color={delinquent.length ? C.red : '#111827'} sub={`Delinquent: ${delinquent.length}`} />
            </View>

            <Section title="Requests Awaiting Permit" count={awaitingPermit.length}>
              {awaitingPermit.length === 0 && <Empty text="No pending permit requests." />}
              {awaitingPermit.map((r) => (
                <LoanCard key={r.id} r={r} showBorrower>
                  <Btn small title="Approve & Release" color={theme.primary}
                    onPress={() => run(() => permitBorrow({ tech: user, rec: r }), `Approved ${r.borrowerName}'s request.`)} />
                </LoanCard>
              ))}
            </Section>

            <Section title="Return Waiver & Condition Check" count={onHold.length}>
              {onHold.length === 0 && <Empty text="No active items currently out for inspection." />}
              {onHold.map((r) => (
                <LoanCard key={r.id} r={r} showBorrower>
                  <Text style={{ fontSize: 12.5, marginRight: 10 }}>Claimed: {r.returnCondition || '—'} • Qty {r.pendingReturnQuantity}</Text>
                  <Btn small title="Inspect" color={theme.primary} onPress={() => openInspect(r)} />
                </LoanCard>
              ))}
            </Section>

            <Section title="Requires payment" count={needsPayment.length}>
              {needsPayment.length === 0 && <Empty text="No unpaid damages." />}
              {needsPayment.map((r) => (
                <LoanCard key={r.id} r={r} showBorrower>
                  <Btn small title="Payment received → close" color={C.purple}
                    onPress={() => run(() => settlePayment({ tech: user, rec: r }), 'Payment recorded; record closed.')} />
                </LoanCard>
              ))}
            </Section>

            <Section title="Active loans" count={activeLoans.length}>
              {activeLoans.length === 0 && <Empty text="No items currently out." />}
              {activeLoans.map((r) => <LoanCard key={r.id} r={r} showBorrower />)}
            </Section>
          </>
        )}
      </Page>

      <BorrowDialog visible={borrowOpen} onClose={() => setBorrowOpen(false)} />
      <ReturnDialog visible={returnOpen} onClose={() => setReturnOpen(false)} />
      <WaiverDialog visible={!!waiver} record={waiver} onClose={() => setWaiver(null)} />

      {/* Inspect Returned Item Modal */}
      <Sheet visible={!!inspect} onClose={() => setInspect(null)} title="Inspect Returned Item"
        footer={<><Btn title="Cancel" kind="outline" onPress={() => setInspect(null)} style={{ marginRight: 8 }} />
          <Btn title={isBrokenText(inspCond) ? 'Flag: Requires payment' : 'Verify Return'} color={isBrokenText(inspCond) ? C.red : theme.primary} onPress={doInspect} /></>}>
        {inspect && (
          <>
            <Text style={{ fontWeight: '800' }}>{inspect.pendingReturnQuantity} x {inspect.equipmentName} ({inspect.modelCode})</Text>
            <Text style={{ color: C.grey, marginVertical: 6 }}>From {inspect.borrowerName} • Claimed: {inspect.returnCondition || '—'}</Text>
            <Label>What did you find?</Label>
            <Chips options={CONDITIONS} value={inspCond} onChange={setInspCond} color={theme.primary} />
            <Field label="Note (optional)" value={inspNote} onChangeText={setInspNote} multiline />
          </>
        )}
      </Sheet>

      {/* Settings Modal matching Flutter's Student/User Settings dialog */}
      <Sheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} title={`${user.role} Settings`}
        footer={<>
          <Btn title="Cancel" kind="outline" small onPress={() => setSettingsOpen(false)} style={{ marginRight: 8 }} />
          <Btn title="Save" small color={theme.primary} onPress={() => setSettingsOpen(false)} />
        </>}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <Text style={{ fontSize: 13.5, fontWeight: '600' }}>Due-date & delinquency alerts</Text>
          <Switch value={alertsOn} onValueChange={setAlertsOn} trackColor={{ true: theme.primary }} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <Text style={{ fontSize: 13.5, fontWeight: '600' }}>Compact web card spacing</Text>
          <Switch value={compactCards} onValueChange={setCompactCards} trackColor={{ true: theme.primary }} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <Text style={{ fontSize: 13.5, fontWeight: '600' }}>Equipment condition notifications</Text>
          <Switch value={condNotifs} onValueChange={setCondNotifs} trackColor={{ true: theme.primary }} />
        </View>
        <Btn kind="outline" color={C.red} title="→  Log out" onPress={() => { setSettingsOpen(false); signOut(); }} />
      </Sheet>

      {/* Lab Members Modal matching Flutter's "<Lab> • Members" dialog */}
      <Sheet visible={membersOpen} onClose={() => setMembersOpen(false)} title={`${user.labName} • Members`}
        footer={<Btn title="Close" kind="outline" small onPress={() => setMembersOpen(false)} />}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', borderBottomWidth: 1, borderBottomColor: C.line, marginBottom: 14 }}>
          <TouchableOpacity onPress={() => setMemberTab('Students')} style={{ paddingBottom: 8, borderBottomWidth: memberTab === 'Students' ? 2 : 0, borderBottomColor: theme.primary }}>
            <Text style={{ fontWeight: '700', color: memberTab === 'Students' ? theme.primary : C.grey }}>Students ({students.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setMemberTab('Teachers')} style={{ paddingBottom: 8, borderBottomWidth: memberTab === 'Teachers' ? 2 : 0, borderBottomColor: theme.primary }}>
            <Text style={{ fontWeight: '700', color: memberTab === 'Teachers' ? theme.primary : C.grey }}>Teachers ({teachers.length})</Text>
          </TouchableOpacity>
        </View>
        {(memberTab === 'Students' ? students : teachers).length === 0 ? (
          <Text style={{ textAlign: 'center', color: C.grey, paddingVertical: 24 }}>
            No registered {memberTab.toLowerCase()} yet.
          </Text>
        ) : (
          (memberTab === 'Students' ? students : teachers).map((m) => (
            <View key={m.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
              <Text style={{ fontWeight: '700', fontSize: 13.5 }}>{m.fullName} ({m.userId})</Text>
              <Text style={{ fontSize: 12, color: C.grey }}>{m.department || 'General'} • {m.email}</Text>
            </View>
          ))
        )}
      </Sheet>
    </View>
  );
}