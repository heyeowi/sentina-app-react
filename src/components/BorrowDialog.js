import { useMemo, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { submitBorrow } from '../lib/actions';
import {
  addDays, formatShortDate,
  isAvailable,
  MAX_OVERALL,
  MAX_PER_ITEM,
  maxBorrowDays, remainingItem, remainingOverall,
  searchFaculty,
} from '../lib/rules';
import { Btn, C, Chips, EquipImage, ErrorBox, Field, Label, roleTheme, Sheet, Stepper } from './ui';

export default function BorrowDialog({ visible, onClose, initialEquipment }) {
  const { user, data, run } = useApp();
  const [eqId, setEqId] = useState(initialEquipment ? initialEquipment.id : null);
  const [qty, setQty] = useState(1);
  const [days, setDays] = useState(1);
  const [mode, setMode] = useState('Urgent');
  const [startOffset, setStartOffset] = useState(1);
  const [profQ, setProfQ] = useState('');
  const [prof, setProf] = useState(null);
  const [purpose, setPurpose] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const items = useMemo(() => data.equipment.filter(isAvailable), [data.equipment]);
  if (!user) return null;

  const theme = roleTheme(user.role, user.labName);
  const selected = items.find((e) => e.id === eqId) || items[0] || null;
  const itemLeft = selected ? remainingItem(data.borrows, user.userId, selected.id) : 0;
  const overallLeft = remainingOverall(data.borrows, user.userId);
  const maxQty = selected ? Math.max(0, Math.min(itemLeft, selected.availableStock, MAX_PER_ITEM)) : 0;
  const safeQty = Math.min(Math.max(qty, maxQty > 0 ? 1 : 0), maxQty);
  const startDate = mode === 'Urgent' ? new Date() : addDays(new Date(), startOffset);
  const matches = user.role === 'Student' && profQ.trim() && !prof ? searchFaculty(data.profiles, profQ, user.labName) : [];

  const submit = async () => {
    setErr(null);
    if (!selected) return setErr(`No equipment available in ${user.labName}.`);
    if (overallLeft <= 0) return setErr(`Overall borrow cap of ${MAX_OVERALL} units reached. Return an item first.`);
    if (itemLeft <= 0) return setErr(`Per-item cap of ${MAX_PER_ITEM} units reached for ${selected.name}.`);
    if (safeQty < 1) return setErr('Quantity must be at least 1.');

    let chosen = prof;
    if (user.role === 'Student' && !chosen) {
      if (!profQ.trim()) return setErr("Type your professor's name and pick from the matches.");
      if (matches.length === 0) return setErr(`No registered professor matching "${profQ}" in ${user.labName}.`);
      if (matches.length > 1) return setErr('Multiple professors match. Tap the exact professor below.');
      chosen = matches[0];
    }
    if (!purpose.trim()) return setErr('Please enter your purpose or lab activity.');

    setBusy(true);
    const ok = await run(
      () => submitBorrow({
        user, equipment: selected, quantity: safeQty, days, mode, startDate,
        professor: user.role === 'Student' ? chosen : null, purpose: purpose.trim(),
      }),
      `Submitted ${mode} request for ${safeQty} x ${selected.name}.`
    );
    setBusy(false);
    if (ok) { setPurpose(''); setProf(null); setProfQ(''); onClose(); }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={`Borrow / Reserve • ${user.labName}`}
      footer={<><Btn title="Cancel" kind="outline" onPress={onClose} style={{ marginRight: 8 }} />
        <Btn title={busy ? 'Sending…' : 'Submit Request'} color={theme.primary} onPress={submit} disabled={busy || !selected} /></>}>
      <Text style={{ fontSize: 11.5, color: C.grey, marginBottom: 10 }}>
        {user.fullName} ({user.role}) • Max {MAX_PER_ITEM}/item • {overallLeft}/{MAX_OVERALL} overall left
      </Text>
      <ErrorBox text={err} />

      <Label>Request Type</Label>
      <Chips options={['Urgent', 'Reserved']} value={mode} onChange={setMode} color={theme.primary} />
      {mode === 'Reserved' && (
        <>
          <Label>Start date: {formatShortDate(startDate)} (in {startOffset} day/s)</Label>
          <Stepper value={startOffset} onChange={setStartOffset} min={1} max={60} accent={theme.primary} />
        </>
      )}

      <Label>Equipment</Label>
      <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: 10, maxHeight: 170, marginBottom: 10 }}>
        <ScrollView nestedScrollEnabled>
          {items.length === 0 && <Text style={{ padding: 12, color: C.grey }}>Nothing available right now.</Text>}
          {items.slice(0, 60).map((e) => (
            <TouchableOpacity key={e.id} onPress={() => { setEqId(e.id); setQty(1); }}
              style={{ flexDirection: 'row', alignItems: 'center', padding: 8, backgroundColor: selected && selected.id === e.id ? theme.soft : '#fff' }}>
              <EquipImage path={e.imagePath} size={30} />
              <Text style={{ marginLeft: 8, flex: 1, fontSize: 13 }}>{e.name} ({e.modelCode})</Text>
              <Text style={{ fontSize: 12, color: C.grey }}>{e.availableStock} left</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <Label>Quantity (max {maxQty})</Label>
      <Stepper value={safeQty} onChange={setQty} min={maxQty > 0 ? 1 : 0} max={maxQty} accent={theme.primary} />

      <Label>Duration: {days} day(s) (max {maxBorrowDays(user)})</Label>
      <Stepper value={days} onChange={setDays} min={1} max={maxBorrowDays(user)} accent={theme.primary} />
      <Text style={{ fontSize: 12, color: C.grey, marginBottom: 10 }}>Due: {formatShortDate(addDays(startDate, days))}</Text>

      {user.role === 'Student' && (
        <>
          <Field label="Professor's Name (Type to search)" value={prof ? prof.fullName : profQ}
            onChangeText={(t) => { setProf(null); setProfQ(t); }} placeholder="e.g. Santos" />
          {matches.map((p) => (
            <TouchableOpacity key={p.id} onPress={() => { setProf(p); setProfQ(p.fullName); }}
              style={{ padding: 9, borderWidth: 1, borderColor: C.line, borderRadius: 8, marginBottom: 6 }}>
              <Text style={{ fontWeight: '600' }}>{p.fullName}</Text>
              <Text style={{ fontSize: 12, color: C.grey }}>{p.email}</Text>
            </TouchableOpacity>
          ))}
        </>
      )}
      <Field label="Purpose / Activity" value={purpose} onChangeText={setPurpose} multiline placeholder="Lab experiment, class practical, or activity" />
    </Sheet>
  );
}