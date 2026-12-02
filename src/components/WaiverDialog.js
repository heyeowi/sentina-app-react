// components/WaiverDialog.js
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { approveWaiver, declineWaiver } from '../lib/actions';
import { durationDays, formatShortDate } from '../lib/rules';
import { Btn, C, EquipImage, roleTheme, Sheet, Tag } from './ui';

export default function WaiverDialog({ visible, onClose, record }) {
  const { user, data, run } = useApp();
  const [busy, setBusy] = useState(false);
  if (!record || !user) return null;
  const theme = roleTheme(user.role, user.labName);
  const eq = data.equipment.find((e) => e.id === record.equipmentId);

  const act = async (fn, msg) => {
    setBusy(true);
    const ok = await run(() => fn({ prof: user, record }), msg);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Professor Waiver Review"
      footer={<>
        <Btn title="Cancel" kind="outline" small onPress={onClose} style={{ marginRight: 6 }} />
        <Btn title="Decline" color="#E53935" small disabled={busy} style={{ marginRight: 6 }}
          onPress={() => act(declineWaiver, `Waiver declined for ${record.borrowerName}; stock restored.`)} />
        <Btn title="Approve Waiver" color={theme.primary} small disabled={busy}
          onPress={() => act(approveWaiver, `Waiver approved for ${record.borrowerName}.`)} />
      </>}>
      <View style={{ flexDirection: 'row', backgroundColor: theme.bg, borderRadius: 12, padding: 10, marginBottom: 12 }}>
        <EquipImage path={eq && eq.imagePath} size={60} />
        <View style={{ marginLeft: 10, flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 15 }}>{record.equipmentName}</Text>
          <Text style={{ fontSize: 12, color: C.grey }}>Code: {record.modelCode} • {record.labName}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
            <View style={{ marginRight: 6, marginBottom: 4 }}><Tag text={`Qty: ${record.quantity}`} color={theme.primary} bg={theme.badgeBg} /></View>
            <View style={{ marginRight: 6, marginBottom: 4 }}><Tag text={`${durationDays(record)} day(s)`} color={theme.primary} bg={theme.badgeBg} /></View>
            <View style={{ marginBottom: 4 }}><Tag text={`Due: ${formatShortDate(record.dueDate)}`} color={theme.primary} bg={theme.badgeBg} /></View>
          </View>
        </View>
      </View>
      <Text style={{ fontWeight: '700' }}>Student: {record.borrowerName} (ID: {record.borrowerId})</Text>
      <Text style={{ marginTop: 4 }}>Department: {record.department}</Text>
      <Text style={{ marginTop: 4 }}>Professor indicated: {record.professorName || '-'} ({record.professorEmail || 'no email'})</Text>
      <View style={{ backgroundColor: '#F9FAFB', borderRadius: 10, padding: 10, marginVertical: 10, borderWidth: 1, borderColor: C.line }}>
        <Text style={{ fontSize: 13 }}>Purpose: {record.purpose}</Text>
      </View>
    </Sheet>
  );
}