import { useState } from 'react';
import { Switch, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import BorrowDialog from '../components/BorrowDialog';
import ReturnDialog from '../components/ReturnDialog';
import {
  Btn,
  C,
  Chips,
  EquipImage,
  Field, Label, Logo,
  Page,
  Panel,
  ScrollList,
  Select,
  Sheet,
  Stat,
  TOP_INSET,
  Tag,
  gradStyle,
  roleTheme,
  statusColor,
  useWide
} from '../components/ui';
import WaiverDialog from '../components/WaiverDialog';
import { useApp } from '../context/AppContext';
import { flagReturn, markNotificationsRead, permitBorrow, setEquipmentAvailability, setEquipmentCondition, settlePayment, verifyReturn } from '../lib/actions';
import {
  CONDITIONS, MAX_OVERALL, MAX_PER_ITEM,
  activeUnits,
  conditionDisplay, formatShortDate, initials, isAvailable, isBrokenText, isDelinquent,
  labHours, maxBorrowDays, notifIsForUser, recordMatchesFaculty, remainingOverall, remainingToReturn,
} from '../lib/rules';

const Empty = ({ text }) => <Text style={{ color: C.grey, fontSize: 13 }}>{text}</Text>;
const sum = (arr, f) => arr.reduce((t, x) => t + (Number(f(x)) || 0), 0);

const AUDIT_COLORS = {
  DELINQUENCY: '#C62828',
  CONDITION_ALERT: '#BF360C',
  CONDITION: '#BF360C',
  PAYMENT_WAIVER: '#6A1B9A',
  WAIVER_ACK: '#6A1B9A',
  PAYMENT_CONFIRMED: '#6A1B9A',
  RETURN: '#2E7D32',
  RETURN_STATUS: '#2E7D32',
};

function LoanCard({ r, children, showBorrower, T }) {
  return (
    <View style={{ borderWidth: 1, borderColor: T.soft, backgroundColor: '#fff', borderRadius: 14, padding: 12, marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <Text style={{ flex: 1, fontWeight: '800', fontSize: 14, marginRight: 8 }}>{r.quantity}x {r.equipmentName} ({r.modelCode})</Text>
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
      {children ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>{children}</View> : null}
    </View>
  );
}

function Bar({ pct, color }) {
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: color + '33', overflow: 'hidden', marginTop: 8 }}>
      <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: 8, backgroundColor: color }} />
    </View>
  );
}

function TopBtn({ title, onPress, color, outline, compact }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}
      style={{
        paddingVertical: compact ? 7 : 9,
        paddingHorizontal: compact ? 10 : 14,
        borderRadius: 12,
        marginRight: 6,
        marginBottom: compact ? 4 : 0,
        backgroundColor: outline ? '#fff' : color,
        borderWidth: outline ? 1 : 0,
        borderColor: color,
      }}>
      <Text style={{ color: outline ? color : '#fff', fontWeight: '700', fontSize: compact ? 12 : 13 }}>{title}</Text>
    </TouchableOpacity>
  );
}

function Tabs({ options, value, onChange, color }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', borderBottomWidth: 1, borderBottomColor: '#E5E7EB', marginBottom: 12 }}>
      {options.map((o) => (
        <TouchableOpacity key={o} onPress={() => onChange(o)}
          style={{ paddingVertical: 8, paddingHorizontal: 12, borderBottomWidth: 2, borderBottomColor: o === value ? color : 'transparent' }}>
          <Text style={{ color: o === value ? color : C.grey, fontWeight: '700', fontSize: 13 }}>{o}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function SettingRow({ label, value, onChange, color }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
      <Text style={{ flex: 1, fontSize: 13.5, marginRight: 8 }}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: color, false: '#D1D5DB' }} thumbColor="#fff" />
    </View>
  );
}

export default function DashboardScreen({ nav }) {
  const { user, data, run, signOut, refresh } = useApp();
  const wide = useWide(900);
  const { height: winH } = useWindowDimensions();
  // every list stops at about 3 cards (or 3 notices) and scrolls inside its own panel
  const boxH = Math.min(400, Math.max(230, Math.round(winH * 0.4)));
  const noteH = 260;
  const matrixH = 540; // about 4 cards
  const [borrowOpen, setBorrowOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [memberTab, setMemberTab] = useState('Students');
  const [reqTab, setReqTab] = useState('req');
  const [bubble, setBubble] = useState(false);
  const [matrix, setMatrix] = useState('All');
  const [stockOpen, setStockOpen] = useState(false);
  const [matrixOpen, setMatrixOpen] = useState(false);
  const [alerts, setAlerts] = useState(true);
  const [condNotifs, setCondNotifs] = useState(true);
  const [waiver, setWaiver] = useState(null);
  const [inspect, setInspect] = useState(null);
  const [inspCond, setInspCond] = useState('Good / Intact');
  const [inspNote, setInspNote] = useState('');

  const showStock = wide || stockOpen;
  const showMatrix = wide || matrixOpen;

  const isTech = user.role === 'Lab Technician';
  const isFaculty = user.role === 'Faculty';
  const T = roleTheme(user.role);
  const unread = data.notifications.filter((n) => notifIsForUser(n, user) && !n.isRead).length;

  // ---- numbers ----
  const eqs = data.equipment;
  const totalUnits = sum(eqs, (e) => e.totalStock);
  const availUnits = sum(eqs, (e) => e.availableStock);
  const brokenUnits = sum(eqs, (e) => e.brokenStock);
  const readyTypes = eqs.filter(isAvailable).length;

  const mine = data.borrows.filter((r) => r.borrowerId.toLowerCase() === user.userId.toLowerCase());
  const isActive = (r) => r.labPermitted && remainingToReturn(r) > 0 && !['On Hold', 'Returned', 'Waiver Declined'].includes(r.status);
  const myActive = mine.filter(isActive);
  const myOverdue = mine.filter(isDelinquent).length;
  const out = activeUnits(data.borrows, user.userId);
  const left = remainingOverall(data.borrows, user.userId);
  const myWaitlist = (data.waitlist || []).filter((w) => w.userId === user.id && !w.notified).length;

  const facRecords = isFaculty ? data.borrows.filter((r) => recordMatchesFaculty(r, user)) : [];
  const pendingWaivers = facRecords.filter((r) => r.waiverStatus === 'Pending Prof Waiver');
  const facPayment = facRecords.filter((r) => r.status === 'Requires payment');
  const approvedCount = facRecords.filter((r) => r.waiverStatus === 'Approved').length;
  const ratePct = facRecords.length ? Math.round((approvedCount / facRecords.length) * 100) : 100;
  const myNotifs = data.notifications.filter((n) => notifIsForUser(n, user)).slice(0, 30);

  const awaitingPermit = data.borrows.filter((r) =>
    !r.labPermitted && ['Not Required', 'Approved'].includes(r.waiverStatus) &&
    !['Returned', 'Waiver Declined', 'On Hold', 'Requires payment'].includes(r.status));
  const onHold = data.borrows.filter((r) => r.status === 'On Hold');
  const needsPayment = data.borrows.filter((r) => r.status === 'Requires payment');
  const activeLoans = data.borrows.filter((r) => isActive(r));
  const delinquent = data.borrows.filter(isDelinquent);
  const profWaiversOpen = data.borrows.filter((r) => r.waiverStatus === 'Pending Prof Waiver').length;
  const confirmedPay = data.borrows.filter((r) => r.paymentWaiverStatus === 'Student Payment Confirmed').length;
  const matrixRows = data.borrows.filter((r) =>
    matrix === 'All' ? true
      : matrix === 'Permit' ? awaitingPermit.includes(r)
      : matrix === 'On Hold' ? r.status === 'On Hold'
      : matrix === 'Payments' ? r.status === 'Requires payment' || r.paymentWaiverStatus === 'Student Payment Confirmed'
      : isDelinquent(r));

  const openInspect = (r) => { setInspect(r); setInspCond('Good / Intact'); setInspNote(''); };
  const doInspect = async () => {
    const r = inspect;
    const fn = isBrokenText(inspCond)
      ? () => flagReturn({ tech: user, rec: r, inspected: inspCond, note: inspNote.trim() })
      : () => verifyReturn({ tech: user, rec: r, condition: inspCond, note: inspNote.trim() });
    const ok = await run(fn, isBrokenText(inspCond) ? 'Flagged as Requires payment.' : `Verified return for ${r.equipmentName}.`);
    if (ok) setInspect(null);
  };

  const roleWord = isTech ? 'Lab Technician Control' : isFaculty ? 'Faculty Workspace' : 'Student Hub';
  const row = { flexDirection: wide ? 'row' : 'column' };

  const navButtons = (
    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: wide ? 0 : 10 }}>
      <TopBtn compact={!wide} title="▦ Equipment" color={T.main} onPress={() => nav.push('Catalog')} />
      {isTech && <TopBtn compact={!wide} title={wide ? 'Member' : 'Members'} color={T.main} outline onPress={() => setMembersOpen(true)} />}
      {isTech && <TopBtn compact={!wide} title={wide ? 'Audit & Delinquency' : 'Audit'} color={T.main} outline onPress={() => nav.push('Audit')} />}
      {!isTech && <TopBtn compact={!wide} title="Return" color="#15803D" onPress={() => setReturnOpen(true)} />}
    </View>
  );

  // ---- top bar ----
  const topBar = (
    <View
      style={{
        paddingHorizontal: wide ? 16 : 14,
        paddingTop: wide ? 12 : TOP_INSET,
        paddingBottom: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: T.soft,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Logo size={38} radius={12} style={{ flexShrink: 0 }} />
        <View style={{ marginLeft: 10, flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
            <Text style={{ fontSize: 17, fontWeight: '800', marginRight: 6 }} numberOfLines={1}>
              SENTINA
            </Text>
            <Tag text={user.role.toUpperCase()} color={T.main} />
          </View>
          <Text
            style={{ fontSize: 11.5, color: C.grey, flexShrink: 1 }}
            numberOfLines={wide ? 1 : 2}
          >
            {user.labName} • {roleWord}
          </Text>
        </View>
        {wide && navButtons}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: wide ? 6 : 0, flexShrink: 0 }}>
          <TouchableOpacity onPress={() => setBubble(!bubble)} style={{ padding: 4 }}>
            <Text style={{ fontSize: 19 }}>
              🔔{unread > 0 ? <Text style={{ fontSize: 12, color: C.red, fontWeight: '800' }}>{unread}</Text> : null}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setSettingsOpen(true)} style={{ padding: 4, marginLeft: 6 }}>
            <Text style={{ fontSize: 19 }}>⚙️</Text>
          </TouchableOpacity>
          <View
            style={{
              marginLeft: 8,
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: T.soft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: T.main, fontWeight: '800', fontSize: 12 }}>
              {initials(user.fullName).slice(0, 2)}
            </Text>
          </View>
        </View>
      </View>
      {!wide && navButtons}
    </View>
  );

  // ---- hero + side card ----
  const firstName = (user.fullName || '').split(' ')[0];
  const heroTitle = isTech ? `${user.fullName} — Lab Operations Console` : isFaculty ? `Prof. ${user.fullName.replace(/^Prof\.?\s*/i, '')} — Faculty Desk` : `Hi ${firstName}, Ready for Lab?`;
  const heroPill = isTech ? `LAB TECH OPERATIONS • ${user.labName} • ${labHours(user.labName)}`
    : isFaculty ? `FACULTY PORTAL • ${user.labName} • Authorization & Class Hub`
    : `STUDENT PORTAL • ${user.labName} • ${labHours(user.labName)}`;
  const heroSub = isTech
    ? `Units: ${availUnits}/${totalUnits} (${readyTypes}/${eqs.length} types) • Permit: ${awaitingPermit.length} • On Hold/Check: ${onHold.length} • Prof Waivers: ${profWaiversOpen} • Delinquent: ${delinquent.length}`
    : isFaculty
      ? `Dept: ${user.department || '-'} • Quota: ${out}/${MAX_OVERALL} total (Max ${MAX_PER_ITEM}/item) • Payment Waivers: ${facPayment.length}`
      : `ID: ${user.userId} • Section: ${user.department || '-'} • Quota: ${out}/${MAX_OVERALL} (${left} left) • Max ${MAX_PER_ITEM}/item • Up to ${maxBorrowDays(user)} days`;

  const hero = (
    <View style={[{ flex: wide ? 1.15 : undefined, borderRadius: 22, padding: wide ? 20 : 16, margin: 6, justifyContent: 'center' }, gradStyle(T.grad)]}>
      <View style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 10 }}>
        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 11 }}>{heroPill}</Text>
      </View>
      <Text style={{ color: '#fff', fontSize: wide ? 26 : 20, fontWeight: '800' }}>{heroTitle}</Text>
      <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 12.5, marginTop: 6 }}>{heroSub}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 14 }}>
        {!isTech && (
          <TouchableOpacity onPress={() => setBorrowOpen(true)} style={{ backgroundColor: '#fff', borderRadius: 22, paddingVertical: 9, paddingHorizontal: 16, marginRight: 8, marginBottom: 6 }}>
            <Text style={{ color: T.main, fontWeight: '700', fontSize: 13 }}>⊕  {isFaculty ? 'Borrow Waiver / Request' : (left > 0 ? 'Borrow / Reserve' : `Quota Full (${MAX_OVERALL}/${MAX_OVERALL})`)}</Text>
          </TouchableOpacity>
        )}
        {isFaculty && (
          <TouchableOpacity onPress={refresh} style={{ borderWidth: 1, borderColor: '#fff', borderRadius: 22, paddingVertical: 9, paddingHorizontal: 16, marginBottom: 6 }}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>↻  Refresh</Text>
          </TouchableOpacity>
        )}
        {isTech && (
          <>
            <TouchableOpacity onPress={() => nav.push('Catalog')} style={{ backgroundColor: '#fff', borderRadius: 22, paddingVertical: 9, paddingHorizontal: 16, marginRight: 8, marginBottom: 6 }}>
              <Text style={{ color: T.main, fontWeight: '700', fontSize: 13 }}>▦  Browse Equipment</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setMembersOpen(true)} style={{ backgroundColor: '#fff', borderRadius: 22, paddingVertical: 9, paddingHorizontal: 16, marginBottom: 6 }}>
              <Text style={{ color: T.main, fontWeight: '700', fontSize: 13 }}>👥  Members</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );

  const sideCard = (
    <View style={{ flex: wide ? 1 : undefined, backgroundColor: '#fff', borderRadius: 22, borderWidth: 1, borderColor: T.soft, padding: wide ? 20 : 16, margin: 6, justifyContent: 'center' }}>
      {isTech ? (
        <>
          <Text style={{ fontSize: 16, fontWeight: '700' }}>Lab Total Units Availability</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
            <Text style={{ fontSize: wide ? 34 : 28, fontWeight: '800', color: T.main, marginRight: 12 }}>{availUnits} / {totalUnits}</Text>
            <Text style={{ fontSize: 12.5 }}>{readyTypes}/{eqs.length} equipment types ready ({totalUnits ? Math.round((availUnits / totalUnits) * 100) : 0}% units)</Text>
          </View>
          <Bar pct={totalUnits ? (availUnits / totalUnits) * 100 : 0} color={T.main} />
          <Text style={{ fontSize: 12, color: C.grey, marginTop: 10 }}>Broken/Damaged qty: {brokenUnits} • On hold/Check: {onHold.length} • Confirmed Waivers: {confirmedPay}</Text>
        </>
      ) : isFaculty ? (
        <>
          <Text style={{ fontSize: 16, fontWeight: '700' }}>Class Waiver Authorization Rate</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
            <Text style={{ fontSize: wide ? 34 : 28, fontWeight: '800', color: T.main, marginRight: 12 }}>{ratePct}%</Text>
            <Text style={{ fontSize: 12.5 }}>{approvedCount} approved of {facRecords.length} student requests</Text>
          </View>
          <Bar pct={ratePct} color={T.main} />
          <Text style={{ fontSize: 12, color: C.grey, marginTop: 10 }}>Total units: {availUnits}/{totalUnits} • Broken/Damaged qty: {brokenUnits} • Overdue: {facRecords.filter(isDelinquent).length}</Text>
        </>
      ) : (
        <>
          <Text style={{ fontSize: 16, fontWeight: '700' }}>My Borrowing Quota (Max {MAX_PER_ITEM}/Item • Max {MAX_OVERALL} Total)</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
            <Text style={{ fontSize: wide ? 34 : 28, fontWeight: '800', color: T.main, marginRight: 12 }}>{out} / {MAX_OVERALL}</Text>
            <Text style={{ fontSize: 12.5 }}>{left} units remaining across all equipment</Text>
          </View>
          <Bar pct={(out / MAX_OVERALL) * 100} color={T.main} />
          <Text style={{ fontSize: 12, color: C.grey, marginTop: 10 }}>Lab equipment ready: {readyTypes}/{eqs.length} types ({availUnits}/{totalUnits} units) • Broken qty: {brokenUnits}</Text>
        </>
      )}
    </View>
  );

  const requestsList = mine.filter((r) => !isActive(r) && r.status !== 'Returned');
  const historyList = mine.filter((r) => r.status === 'Returned');

  return (
    <View style={{ flex: 1 }}>
      {topBar}
      {bubble && (
        <View style={{ position: 'absolute', right: 14, top: (wide ? 68 : TOP_INSET + 56), zIndex: 20, width: 320, maxWidth: '92%', backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: T.soft, padding: 14, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, elevation: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ fontWeight: '800', fontSize: 14 }}>Notifications</Text>
            <TouchableOpacity onPress={() => { setBubble(false); nav.push('Notifications'); }}><Text style={{ color: T.main, fontWeight: '700', fontSize: 12.5 }}>See all</Text></TouchableOpacity>
          </View>
          {myNotifs.length === 0 && <Text style={{ color: C.grey, fontSize: 13 }}>No notifications yet.</Text>}
          <ScrollList max={170}>
            {myNotifs.map((n) => (
              <View key={n.id} style={{ backgroundColor: T.soft, borderRadius: 10, padding: 9, marginBottom: 7 }}>
                <Text style={{ fontSize: 12.5 }} numberOfLines={2}>{n.message}</Text>
              </View>
            ))}
          </ScrollList>
          {unread > 0 && <Text onPress={() => run(() => markNotificationsRead(data.notifications.filter((n) => notifIsForUser(n, user) && !n.isRead).map((n) => n.id)))}
            style={{ color: T.main, fontWeight: '700', fontSize: 12, textAlign: 'right' }}>Mark all read</Text>}
        </View>
      )}
      <Page bg={T.bg} maxWidth="100%">
        {alerts && (isTech ? (myOverdue > 0 || delinquent.length > 0) : myOverdue > 0) && (
          <View style={{ backgroundColor: '#FEE2E2', borderWidth: 1.2, borderColor: '#DC2626', borderRadius: 12, padding: 12, margin: 6, marginBottom: 8 }}>
            <Text style={{ color: '#7F1D1D', fontWeight: '700', fontSize: 13 }}>
              {isTech || isFaculty ? `OVERDUE / DELINQUENT ALERT: ${Math.max(delinquent.length, myOverdue)} past-deadline record(s) in ${user.labName}.` : 'OVERDUE / DELINQUENT ALERT: You have passed your return deadline.'}
            </Text>
          </View>
        )}
        <View style={row}>{hero}{sideCard}</View>

        {/* ===== STUDENT ===== */}
        {!isTech && !isFaculty && (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 }}>
              <Stat color={T.main} label="My Borrowed Units" value={`${out} / ${MAX_OVERALL}`} sub={`Max ${MAX_PER_ITEM} per item`} />
              <Stat color={T.main} label="My Active & Reserved" value={`${myActive.length} / ${mine.length}`} sub={`Notify queue: ${myWaitlist}`} />
              <Stat color={T.main} label="Lab Ready Units" value={`${availUnits} / ${totalUnits}`} sub={`Broken/Damaged qty: ${brokenUnits}`} />
              <Stat color={T.main} label="Max Loan Window" value={`${maxBorrowDays(user)} days`} sub="Urgent or Reserved" />
            </View>
            <View style={row}>
              <Panel style={{ flex: wide ? 1 : undefined, marginRight: wide ? 12 : 0 }} title="Student Guide & Payment Waiver Steps" badge="Student Guide" badgeColor={T.main}>
                <Text style={{ fontSize: 13, marginBottom: 6 }}>• Pick Urgent for right-now borrowing or Reserved with a calendar date (Max {MAX_PER_ITEM}/item, {MAX_OVERALL} total).</Text>
                <Text style={{ fontSize: 13, marginBottom: 6 }}>• Your professor must approve the waiver, then the Lab Technician releases the item.</Text>
                <Text style={{ fontSize: 13 }}>• If an item shows "Requires payment", settle it with the Lab Technician.</Text>
              </Panel>
              <Panel style={{ flex: wide ? 1 : undefined }} title="My Request & Due Updates" badge={`${requestsList.length + myActive.length} items`} badgeColor={T.main}>
                <Tabs options={[`Your Requests (${requestsList.length})`, `Your Due Items (${myActive.length})`]}
                  value={reqTab === 'req' ? `Your Requests (${requestsList.length})` : `Your Due Items (${myActive.length})`}
                  onChange={(o) => setReqTab(o.startsWith('Your Requests') ? 'req' : 'due')} color={T.main} />
                <ScrollList max={boxH}>
                  {(reqTab === 'req' ? requestsList : myActive).length === 0 && <Empty text={reqTab === 'req' ? 'No request updates yet.' : 'No active due items.'} />}
                  {(reqTab === 'req' ? requestsList : myActive).map((r) => (
                    <LoanCard key={r.id} r={r} T={T}>
                      {r.status === 'Requires payment' && <Text style={{ color: C.red, fontSize: 12.5, fontWeight: '700' }}>Payment required — see the Lab Technician.</Text>}
                    </LoanCard>
                  ))}
                </ScrollList>
              </Panel>
            </View>
            <Panel title="My Active Borrowed & Reserved Items" badge={`${myActive.length} active`} badgeColor={T.main}>
              <ScrollList max={boxH}>
                {myActive.length === 0 && <Empty text="No active borrowed or reserved items." />}
                {myActive.map((r) => (
                  <LoanCard key={r.id} r={r} T={T}>
                    <Btn small title="Return this" color="#15803D" onPress={() => setReturnOpen(true)} />
                  </LoanCard>
                ))}
              </ScrollList>
            </Panel>
            <Panel title="Lab Taken & Borrowing History" badge={`${historyList.length} total`} badgeColor={T.main}>
              <ScrollList max={boxH}>
                {historyList.length === 0 && <Empty text="No borrowing records yet." />}
                {historyList.map((r) => <LoanCard key={r.id} r={r} T={T} />)}
              </ScrollList>
            </Panel>
          </>
        )}

        {/* ===== FACULTY ===== */}
        {isFaculty && (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 }}>
              <Stat color={T.main} label="Pending Waivers" value={pendingWaivers.length} sub="Needs approval" />
              <Stat color={T.main} label="Payment Waivers" value={facPayment.length} sub="Acknowledge & Confirm" />
              <Stat color={T.main} label="Students Under Me" value={new Set(facRecords.map((r) => r.borrowerId)).size} sub={`${facRecords.filter(isDelinquent).length} overdue`} />
              <Stat color={T.main} label="Faculty Quota" value={`${out} / ${MAX_OVERALL}`} sub={`Max ${MAX_PER_ITEM}/item • ${maxBorrowDays(user)}d max`} />
            </View>
            <View style={row}>
              <View style={{ flex: wide ? 1 : undefined, marginRight: wide ? 12 : 0 }}>
                <Panel title="Pending Student Waiver Requests" badge={`${pendingWaivers.length} pending`} badgeColor="#D97706">
                  <ScrollList max={boxH}>
                    {pendingWaivers.length === 0 && <Empty text="No pending waivers." />}
                    {pendingWaivers.map((r) => (
                      <LoanCard key={r.id} r={r} T={T} showBorrower>
                        <Btn small title="Review Waiver" color={T.main} onPress={() => setWaiver(r)} />
                      </LoanCard>
                    ))}
                  </ScrollList>
                </Panel>
                <Panel title="Broken Item Payment Waiver Authorization" badge={`${facPayment.length} waivers`} badgeColor={T.main}>
                  <ScrollList max={boxH}>
                    {facPayment.length === 0 && <Empty text="No broken-item payment waivers under your name." />}
                    {facPayment.map((r) => <LoanCard key={r.id} r={r} T={T} showBorrower />)}
                  </ScrollList>
                </Panel>
                <Panel title="Borrow & Waiver Updates" badge={`${myNotifs.length} latest`} badgeColor={T.main}>
                  <ScrollList max={170}>
                    {myNotifs.length === 0 && <Empty text="No recent updates yet." />}
                    {myNotifs.map((n) => (
                      <View key={n.id} style={{ marginBottom: 8 }}>
                        <Text style={{ fontWeight: '700', fontSize: 13 }}>{n.title}</Text>
                        <Text style={{ fontSize: 12.5, color: C.grey }}>{n.message}</Text>
                      </View>
                    ))}
                  </ScrollList>
                </Panel>
              </View>
              <View style={{ flex: wide ? 1 : undefined }}>
                <Panel title="Students Under My Name" badge={`${facRecords.length} records`} badgeColor={T.main}>
                  <ScrollList max={boxH}>
                    {facRecords.length === 0 && <Empty text="No student records under your name yet." />}
                    {facRecords.map((r) => <LoanCard key={r.id} r={r} T={T} showBorrower />)}
                  </ScrollList>
                </Panel>
                <Panel title="My Faculty Borrowing Records" badge={`${mine.length} records`} badgeColor={T.main}>
                  <ScrollList max={boxH}>
                    {mine.length === 0 && <Empty text="No faculty borrowing records yet." />}
                    {mine.map((r) => (
                      <LoanCard key={r.id} r={r} T={T}>
                        {isActive(r) && <Btn small title="Return this" color="#15803D" onPress={() => setReturnOpen(true)} />}
                      </LoanCard>
                    ))}
                  </ScrollList>
                </Panel>
              </View>
            </View>
          </>
        )}

        {/* ===== LAB TECHNICIAN ===== */}
        {isTech && (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 }}>
              <Stat color={T.main} label="Total Units" value={`${availUnits} / ${totalUnits}`} sub={`${readyTypes}/${eqs.length} types ready`} />
              <Stat color={T.main} label="Permit Queue" value={awaitingPermit.length} sub={`${activeLoans.length} active out`} />
              <Stat color={T.main} label="Confirmed Waivers" value={confirmedPay} sub="Ready for status update" />
              <Stat color={T.main} label="On Hold / Broken" value={`${onHold.length} / ${brokenUnits}`} sub={`Delinquent: ${delinquent.length}`} />
            </View>
            <View style={row}>
              <View style={{ flex: wide ? 1 : undefined, marginRight: wide ? 12 : 0 }}>
                <Panel
                  title={
                    wide ? (
                      <Text style={{ fontSize: 16, fontWeight: '800' }}>Equipment Condition & Stock Editor</Text>
                    ) : (
                      <TouchableOpacity
                        onPress={() => setStockOpen(!stockOpen)}
                        activeOpacity={0.75}
                        style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}
                      >
                        <Text style={{ fontSize: 16, fontWeight: '800', marginRight: 6, flexShrink: 1 }}>
                          Equipment Condition & Stock Editor
                        </Text>
                        <Text style={{ fontSize: 13, color: T.main, fontWeight: '800' }}>
                          {stockOpen ? '▲' : '▼'}
                        </Text>
                      </TouchableOpacity>
                    )
                  }
                  badge="Live Stock Control"
                  badgeColor="#0F766E"
                >
                  {showStock && (
                    <>
                      {eqs.length === 0 && <Empty text="No equipment in this lab." />}
                      <ScrollList max={360}>
                        {eqs.map((e) => (
                          <View
                            key={e.id}
                            style={{
                              borderBottomWidth: 1,
                              borderBottomColor: '#F3F4F6',
                              paddingVertical: wide ? 8 : 6,
                              flexDirection: wide ? 'row' : 'column',
                              alignItems: wide ? 'center' : 'stretch',
                            }}
                          >
                            <View style={{ flexDirection: 'row', alignItems: 'center', flex: wide ? 1 : undefined, marginBottom: wide ? 0 : 4, marginRight: wide ? 8 : 0 }}>
                              <EquipImage path={e.imagePath} size={wide ? 32 : 28} />
                              <Text style={{ flex: 1, marginLeft: 8, fontWeight: '700', fontSize: 12.5 }} numberOfLines={1}>
                                {e.name} ({e.availableStock}/{e.totalStock})
                              </Text>
                            </View>
                            <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'stretch' }}>
                              <View style={{ width: wide ? 150 : undefined, marginRight: wide ? 8 : 0, marginBottom: wide ? -10 : 0 }}>
                                <Select
                                  color={T.main}
                                  options={['Good / Ready', 'Needs Cleaning', 'Broken / Damaged']}
                                  value={['Good / Ready', 'Needs Cleaning', 'Broken / Damaged'].includes(e.conditionStatus) ? e.conditionStatus : 'Good / Ready'}
                                  onChange={(v) => run(() => setEquipmentCondition({ tech: user, eq: e, condition: v }), `${e.name}: ${v}`)}
                                />
                              </View>
                              <View style={{ width: wide ? 125 : undefined, marginBottom: wide ? -10 : 0 }}>
                                <Select
                                  color={T.main}
                                  options={['Available', 'Unavailable']}
                                  value={e.availabilityOverride === false || e.status === 'Unavailable' ? 'Unavailable' : 'Available'}
                                  onChange={(v) => run(() => setEquipmentAvailability({ tech: user, eq: e, available: v === 'Available' }), `${e.name}: ${v}`)}
                                />
                              </View>
                            </View>
                          </View>
                        ))}
                      </ScrollList>
                    </>
                  )}
                </Panel>
                <Panel title="Confirmed Payment Waivers (From Professors)" badge={`${confirmedPay} ready`} badgeColor={T.main}>
                  <Text style={{ fontSize: 12.5, color: C.grey }}>• Payment waivers arrive here only after the student updates to "Payment Confirmed" and the professor clicks "Confirm".</Text>
                  <Text style={{ fontSize: 12.5, color: C.grey, marginTop: 4 }}>No teacher-confirmed payment waivers awaiting status update yet.</Text>
                </Panel>
                <Panel title="Requests Awaiting Permit" badge={`${awaitingPermit.length} pending`} badgeColor="#D97706">
                  <ScrollList max={boxH}>
                    {awaitingPermit.length === 0 && <Empty text="No pending permit requests." />}
                    {awaitingPermit.map((r) => (
                      <LoanCard key={r.id} r={r} T={T} showBorrower>
                        <Btn small title="Approve & Release" color={T.main}
                          onPress={() => run(() => permitBorrow({ tech: user, rec: r }), `Approved ${r.borrowerName}'s request.`)} />
                      </LoanCard>
                    ))}
                  </ScrollList>
                </Panel>
                <Panel title="Returns on Hold (Inspect)" badge={`${onHold.length} waiting`} badgeColor={T.main}>
                  <ScrollList max={boxH}>
                    {onHold.length === 0 && <Empty text="No returns waiting for inspection." />}
                    {onHold.map((r) => (
                      <LoanCard key={r.id} r={r} T={T} showBorrower>
                        <Text style={{ fontSize: 12.5, marginRight: 10, marginBottom: 4 }}>Claimed: {r.returnCondition || '—'} • Qty {r.pendingReturnQuantity}</Text>
                        <Btn small title="Inspect" color={T.main} onPress={() => openInspect(r)} />
                      </LoanCard>
                    ))}
                  </ScrollList>
                </Panel>
                <Panel title="Requires Payment" badge={`${needsPayment.length} due`} badgeColor={C.red}>
                  <ScrollList max={boxH}>
                    {needsPayment.length === 0 && <Empty text="No unpaid damages." />}
                    {needsPayment.map((r) => (
                      <LoanCard key={r.id} r={r} T={T} showBorrower>
                        <Btn small title="Payment received → close" color={C.purple}
                          onPress={() => run(() => settlePayment({ tech: user, rec: r }), 'Payment recorded; record closed.')} />
                      </LoanCard>
                    ))}
                  </ScrollList>
                </Panel>
              </View>
              <View style={{ flex: wide ? 1 : undefined }}>
                <Panel title="All Lab Updates & Operations Notes" badge={`${Math.min(30, data.audit.length)} latest`} badgeColor={T.main}>
                  <ScrollList max={noteH}>
                    {data.audit.length === 0 && <Empty text="No updates yet." />}
                    {data.audit.slice(0, 30).map((a) => {
                      const col = AUDIT_COLORS[a.actionType] || T.main;
                      return (
                        <View
                          key={a.id}
                          style={{
                            backgroundColor: '#fff',
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: col + '40',
                            borderLeftWidth: 4,
                            borderLeftColor: col,
                            padding: 10,
                            marginBottom: 8,
                          }}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                            <View style={{ backgroundColor: col + '1A', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 }}>
                              <Text style={{ fontSize: 10, fontWeight: '800', color: col }}>
                                {(a.actionType || 'UPDATE').replace(/_/g, ' ')}
                              </Text>
                            </View>
                            {a.timestamp ? (
                              <Text style={{ fontSize: 11, color: C.grey }}>{formatShortDate(a.timestamp)}</Text>
                            ) : null}
                          </View>
                          <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#111827', lineHeight: 17 }}>
                            {a.summary}
                          </Text>
                          {a.actorName ? (
                            <Text style={{ fontSize: 11, color: C.grey, marginTop: 3 }}>
                              By {a.actorName}{a.actorRole ? ` (${a.actorRole})` : ''}
                            </Text>
                          ) : null}
                        </View>
                      );
                    })}
                  </ScrollList>
                </Panel>
                <Panel title="Return Waiver & Condition Check" badge={`${activeLoans.length} active`} badgeColor="#2563EB">
                  <ScrollList max={boxH}>
                    {activeLoans.length === 0 && <Empty text="No active items currently out." />}
                    {activeLoans.map((r) => <LoanCard key={r.id} r={r} T={T} showBorrower />)}
                  </ScrollList>
                </Panel>
                <Panel
                  title={
                    wide ? (
                      <Text style={{ fontSize: 16, fontWeight: '800' }}>Lab Records Matrix (All)</Text>
                    ) : (
                      <TouchableOpacity
                        onPress={() => setMatrixOpen(!matrixOpen)}
                        activeOpacity={0.75}
                        style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}
                      >
                        <Text style={{ fontSize: 16, fontWeight: '800', marginRight: 6, flexShrink: 1 }}>
                          Lab Records Matrix (All)
                        </Text>
                        <Text style={{ fontSize: 13, color: T.main, fontWeight: '800' }}>
                          {matrixOpen ? '▲' : '▼'}
                        </Text>
                      </TouchableOpacity>
                    )
                  }
                  badge={`${matrixRows.length} records`}
                  badgeColor={T.main}
                >
                  {showMatrix && (
                    <>
                      <Chips options={['All', 'Permit', 'On Hold', 'Payments', 'Delinquent']} value={matrix} onChange={setMatrix} color={T.main} />
                      {matrixRows.length === 0 && <Empty text={`No records match "${matrix}".`} />}
                      <ScrollList max={matrixH}>
                        {matrixRows.slice(0, 200).map((r) => <LoanCard key={r.id} r={r} T={T} showBorrower />)}
                      </ScrollList>
                    </>
                  )}
                </Panel>
              </View>
            </View>
          </>
        )}
        <View style={{ alignItems: 'center', marginTop: 4 }}><Btn small kind="outline" color={C.grey} title="↻ Refresh" onPress={refresh} /></View>
      </Page>

      <BorrowDialog visible={borrowOpen} onClose={() => setBorrowOpen(false)} />
      <ReturnDialog visible={returnOpen} onClose={() => setReturnOpen(false)} />
      <WaiverDialog visible={!!waiver} record={waiver} onClose={() => setWaiver(null)} />

      <Sheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} title={`⚙️  ${user.role} Settings`}
        footer={<><Btn title="Cancel" kind="outline" color={T.main} onPress={() => setSettingsOpen(false)} style={{ marginRight: 8 }} />
          <Btn title="Save" color={T.main} onPress={() => setSettingsOpen(false)} /></>}>
        <SettingRow label="Due-date & delinquency alerts" value={alerts} onChange={setAlerts} color={T.main} />
        <SettingRow label="Equipment condition notifications" value={condNotifs} onChange={setCondNotifs} color={T.main} />
        <Btn kind="outline" color={C.red} title="Log out" onPress={() => { setSettingsOpen(false); signOut(); }} />
      </Sheet>

      <Sheet visible={membersOpen} onClose={() => setMembersOpen(false)} title={`${user.labName} • Members`}
        footer={<Btn title="Close" kind="outline" color={T.main} onPress={() => setMembersOpen(false)} />}>
        {(() => {
          const students = data.profiles.filter((p) => p.role === 'Student');
          const teachers = data.profiles.filter((p) => p.role === 'Faculty');
          const list = memberTab.startsWith('Students') ? students : teachers;
          return (
            <>
              <Tabs options={[`Students (${students.length})`, `Teachers (${teachers.length})`]}
                value={memberTab.startsWith('Students') ? `Students (${students.length})` : `Teachers (${teachers.length})`}
                onChange={(o) => setMemberTab(o)} color={T.main} />
              {list.length === 0 && <Empty text={memberTab.startsWith('Students') ? 'No registered students yet.' : 'No registered teachers yet.'} />}
              {list.map((p) => (
                <View key={p.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
                  <Text style={{ fontWeight: '700' }}>{p.fullName}</Text>
                  <Text style={{ fontSize: 12, color: C.grey }}>{p.userId} • {p.email}{p.department ? ` • ${p.department}` : ''}</Text>
                </View>
              ))}
            </>
          );
        })()}
      </Sheet>

      <Sheet visible={!!inspect} onClose={() => setInspect(null)} title="Inspect Returned Item"
        footer={<><Btn title="Cancel" kind="outline" color={T.main} onPress={() => setInspect(null)} style={{ marginRight: 8 }} />
          <Btn title={isBrokenText(inspCond) ? 'Flag: Requires payment' : 'Verify Return'} color={isBrokenText(inspCond) ? C.red : T.main} onPress={doInspect} /></>}>
        {inspect && (
          <>
            <Text style={{ fontWeight: '800' }}>{inspect.pendingReturnQuantity} x {inspect.equipmentName} ({inspect.modelCode})</Text>
            <Text style={{ color: C.grey, marginVertical: 6 }}>From {inspect.borrowerName} • Claimed: {inspect.returnCondition || '—'}</Text>
            <Label>What did you find?</Label>
            <Chips options={CONDITIONS} value={inspCond} onChange={setInspCond} color={T.main} />
            <Field label="Note (optional)" value={inspNote} onChangeText={setInspNote} multiline />
          </>
        )}
      </Sheet>
    </View>
  );
}