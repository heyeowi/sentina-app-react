// components/ReturnDialog.js
import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { submitReturn } from '../lib/actions';
import { CONDITIONS, formatShortDate, remainingToReturn } from '../lib/rules';
import { Btn, C, Chips, EquipImage, Field, Label, Sheet, Stepper } from './ui';

export default function ReturnDialog({ visible, onClose, initialRecord }) {
  const { user, data, run } = useApp();
  const [selId, setSelId] = useState(initialRecord ? initialRecord.id : null);
  const [qty, setQty] = useState(null);
  const [cond, setCond] = useState('Good / Intact');
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  const loans = data.borrows.filter(
    (r) => r.borrowerId.toLowerCase() === user.userId.toLowerCase() &&
      !['Waiver Declined', 'Pending Waiver', 'On Hold', 'Returned'].includes(r.status) &&
      r.labPermitted && remainingToReturn(r) > 0
  );
  const rec = loans.find((r) => r.id === selId) || loans[0] || null;
  const remaining = rec ? remainingToReturn(rec) : 0;
  const q = Math.min(qty == null ? remaining : qty, remaining);

  const confirm = async () => {
    if (!rec || q <= 0) return;
    setBusy(true);
    const ok = await run(
      () => submitReturn({ user, record: rec, quantity: q, condition: cond, remarks }),
      `Return submitted for ${q} x ${rec.equipmentName} — awaiting Lab Tech inspection.`
    );
    setBusy(false);
    if (ok) { setRemarks(''); setQty(null); onClose(); }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Return Borrowed Equipment"
      footer={loans.length ? <><Btn title="Cancel" kind="outline" onPress={onClose} style={{ marginRight: 8 }} />
        <Btn title={busy ? 'Sending…' : 'Submit Return'} color={C.teal} onPress={confirm} disabled={busy} /></> : null}>
      {loans.length === 0 ? (
        <View style={{ alignItems: 'center', padding: 20 }}>
          <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 22, color: C.green }}>✓</Text>
          </View>
          <Text style={{ fontSize: 17, fontWeight: '800', marginTop: 10 }}>All Clear!</Text>
          <Text style={{ color: C.grey, marginTop: 4, textAlign: 'center', fontSize: 13 }}>You currently have no active items to return.</Text>
        </View>
      ) : (
        <>
          <Label>Select item to return</Label>
          {loans.map((r) => (
            <TouchableOpacity key={r.id} onPress={() => { setSelId(r.id); setQty(null); }}
              style={{ flexDirection: 'row', alignItems: 'center', padding: 9, marginBottom: 6, borderRadius: 10, borderWidth: 1,
                borderColor: rec && rec.id === r.id ? C.teal : C.line, backgroundColor: rec && rec.id === r.id ? '#ECFDF5' : '#fff' }}>
              <EquipImage path={(data.equipment.find((e) => e.id === r.equipmentId) || {}).imagePath} size={34} />
              <View style={{ marginLeft: 8, flex: 1 }}>
                <Text style={{ fontWeight: '700', fontSize: 13 }}>{r.equipmentName} ({r.modelCode})</Text>
                <Text style={{ fontSize: 11.5, color: C.grey }}>{remainingToReturn(r)} to return • Due {formatShortDate(r.dueDate)}</Text>
              </View>
            </TouchableOpacity>
          ))}
          <Label>Quantity to return (max {remaining})</Label>
          <Stepper value={q} onChange={setQty} min={1} max={remaining} accent={C.teal} />
          <Label>Condition of the item</Label>
          <Chips options={CONDITIONS} value={cond} onChange={setCond} color={C.teal} />
          <Field label="Remarks (optional)" value={remarks} onChangeText={setRemarks} multiline />
        </>
      )}
    </Sheet>
  );
}