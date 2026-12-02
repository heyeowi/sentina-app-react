import { useState } from 'react';
import { Text, View } from 'react-native';
import BorrowDialog from '../components/BorrowDialog';
import { Btn, C, Card, EquipImage, Header, Page, Tag, roleTheme } from '../components/ui';
import { useApp } from '../context/AppContext';
import { joinWaitlist } from '../lib/actions';
import { isAvailable as eqAvailable } from '../lib/rules';

export default function DetailScreen({ nav, id }) {
  const { user, data, run } = useApp();
  const [open, setOpen] = useState(false);
  const theme = roleTheme(user.role, user.labName);
  const eq = data.equipment.find((e) => e.id === id);
  if (!eq) return <View style={{ flex: 1 }}><Header title="Equipment" onBack={nav.pop} color={theme.primary} textColor="#fff" /></View>;

  const canBorrow = user && user.role !== 'Lab Technician';
  const isAvailable = eqAvailable(eq);
  const specs = eq.specifications || {};

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Header title={`${eq.labName} • Equipment`} onBack={nav.pop} color={theme.primary} textColor="#fff" borderColor={theme.dark} />
      <Page bg={theme.bg}>
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
            <Tag text={eq.modelCode} color={theme.primary} bg={theme.badgeBg} />
            <Tag text={`Available: ${eq.availableStock}/${eq.totalStock}`} color={isAvailable ? C.green : C.orange} bg={isAvailable ? '#DCFCE7' : '#FEF3C7'} />
          </View>

          <View style={{ height: 180, backgroundColor: theme.soft, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
            <EquipImage path={eq.imagePath} size={130} />
          </View>

          <Text style={{ fontSize: 21, fontWeight: '800', color: '#111827' }}>{eq.name}</Text>
          <Text style={{ fontSize: 12.5, color: C.grey, marginTop: 3 }}>
            {eq.category || 'Equipment'} • {eq.labName}{eq.location ? ` • ${eq.location}` : ''}
          </Text>

          <Text style={{ fontWeight: '700', fontSize: 13, marginTop: 14 }}>Purpose</Text>
          <Text style={{ marginTop: 4, fontSize: 13.5, lineHeight: 20, color: '#374151' }}>{eq.description}</Text>

          {eq.safetyNote ? (
            <View style={{ backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FDE68A', borderRadius: 10, padding: 12, marginTop: 14 }}>
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#92400E' }}>Safety: {eq.safetyNote}</Text>
            </View>
          ) : null}

          {Object.keys(specs).length > 0 && (
            <>
              <Text style={{ fontSize: 15, fontWeight: '800', marginTop: 16, marginBottom: 6 }}>Specifications</Text>
              {Object.keys(specs).map((k) => (
                <Text key={k} style={{ fontSize: 13, marginBottom: 4 }}>• {k}: {String(specs[k])}</Text>
              ))}
            </>
          )}

          {canBorrow && (
            <View style={{ marginTop: 20 }}>
              {isAvailable ? (
                <Btn title="Borrow / Reserve" color={theme.primary} onPress={() => setOpen(true)} />
              ) : (
                <Btn
                  title="🔔 Notify Me When Ready"
                  kind="outline"
                  color={theme.primary}
                  onPress={() => run(() => joinWaitlist({ user, equipment: eq, quantity: 1 }), `You will be notified when ${eq.name} is ready/available.`)}
                />
              )}
            </View>
          )}
        </Card>
      </Page>
      <BorrowDialog visible={open} onClose={() => setOpen(false)} initialEquipment={eq} />
    </View>
  );
}