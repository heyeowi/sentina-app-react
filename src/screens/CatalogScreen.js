import { useState } from 'react';
import { Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import BorrowDialog from '../components/BorrowDialog';
import { Btn, C, Chips, EquipImage, Field, Header, Page, roleTheme, Sheet, Tag } from '../components/ui';
import { useApp } from '../context/AppContext';
import { joinWaitlist } from '../lib/actions';
import { isAvailable } from '../lib/rules';

export default function CatalogScreen({ nav }) {
  const { user, data, run } = useApp();
  const T = roleTheme(user.role);
  const { width } = useWindowDimensions();
  const cols = width >= 1100 ? 4 : width >= 800 ? 3 : width >= 560 ? 2 : 1;
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [pick, setPick] = useState(null);       // equipment shown in the details pop-up
  const [borrowFor, setBorrowFor] = useState(null);
  const canBorrow = user.role !== 'Lab Technician';

  const cats = ['All', ...Array.from(new Set(data.equipment.map((e) => e.category).filter(Boolean)))];
  const items = data.equipment.filter((e) =>
    (cat === 'All' || e.category === cat) &&
    (!q.trim() || (e.name + e.modelCode + (e.category || '') + (e.description || '')).toLowerCase().includes(q.trim().toLowerCase())));

  const eq = pick ? (data.equipment.find((e) => e.id === pick.id) || pick) : null;
  const ok = eq ? isAvailable(eq) : false;
  const specs = (eq && eq.specifications) || {};

  return (
    <View style={{ flex: 1 }}>
      <Header title={`${user.labName} • Equipment`} onBack={nav.pop} grad={T.grad} textColor="#fff" />
      <Page bg={T.bg}>
        <Field placeholder="🔍  Search equipment name, code, or purpose..." value={q} onChangeText={setQ} />
        <Chips options={cats} value={cat} onChange={setCat} color={T.main} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 }}>
          {items.map((e) => {
            const avail = e.availableStock > 0;
            return (
              <View key={e.id} style={{ width: `${100 / cols}%`, padding: 6 }}>
                <TouchableOpacity onPress={() => setPick(e)} activeOpacity={0.85}
                  style={{ backgroundColor: '#fff', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: T.soft }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Tag text={e.modelCode} color={T.main} bg={T.soft} />
                    <Tag text={`${e.availableStock}/${e.totalStock}`} color={avail ? C.green : C.red} bg={avail ? '#DCFCE7' : '#FEE2E2'} />
                  </View>
                  <View style={{ height: 150, borderRadius: 12, borderWidth: 1, borderColor: '#EEF0F3', alignItems: 'center', justifyContent: 'center', marginVertical: 10 }}>
                    <EquipImage path={e.imagePath} size={110} />
                  </View>
                  <Text style={{ fontWeight: '700', fontSize: 14 }} numberOfLines={1}>{e.name}</Text>
                  <Text style={{ color: T.main, fontSize: 12.5, marginTop: 2 }} numberOfLines={1}>
                    {e.conditionStatus}{e.brokenStock > 0 ? ` (${e.brokenStock} broken)` : ''}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
        {items.length === 0 && <Text style={{ color: C.grey, textAlign: 'center', marginTop: 30 }}>No equipment found.</Text>}
      </Page>

      {/* details pop-up, like Flutter's centre dialog */}
      <Sheet visible={!!eq} onClose={() => setPick(null)} title={eq ? eq.name : ''}
        footer={eq && canBorrow ? (
          ok ? <Btn title={`🛒  Borrow / Reserve (Max 3)`} color={T.main} onPress={() => { setBorrowFor(eq); setPick(null); }} style={{ flex: 1 }} />
             : <Btn title="🔔 Notify Me When Ready" kind="outline" color={T.main} style={{ flex: 1 }}
                 onPress={() => { run(() => joinWaitlist({ user, equipment: eq, quantity: 1 }), `You will be notified when ${eq.name} is ready/available.`); setPick(null); }} />
        ) : null}>
        {eq && (
          <>
            <View style={{ flexDirection: 'row' }}><Tag text={eq.modelCode} color={T.main} bg={T.soft} /></View>
            <View style={{ alignSelf: 'center', width: 190, height: 190, borderRadius: 16, borderWidth: 1, borderColor: '#EEF0F3', alignItems: 'center', justifyContent: 'center', marginVertical: 12 }}>
              <EquipImage path={eq.imagePath} size={150} />
            </View>
            <Text style={{ color: C.grey, fontSize: 12.5 }}>{eq.category} • {eq.location}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
              <View style={{ marginRight: 6, marginBottom: 6 }}><Tag text={`Available: ${eq.availableStock}/${eq.totalStock}`} color={ok ? C.green : C.orange} bg={ok ? '#DCFCE7' : '#FEF3C7'} /></View>
              <View style={{ marginRight: 6, marginBottom: 6 }}><Tag text={eq.conditionStatus || 'Good / Ready'} color="#0F766E" bg="#CCFBF1" /></View>
              {eq.brokenStock > 0 && <View style={{ marginBottom: 6 }}><Tag text={`Broken/Damaged: ${eq.brokenStock}`} color={C.red} bg="#FEE2E2" /></View>}
            </View>
            <Text style={{ fontWeight: '700', marginTop: 6 }}>Purpose</Text>
            <Text style={{ marginTop: 4, fontSize: 13.5, lineHeight: 19 }}>{eq.description}</Text>
            {eq.safetyNote ? (
              <View style={{ backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FDE68A', borderRadius: 10, padding: 12, marginTop: 12 }}>
                <Text style={{ fontSize: 12.5, color: '#B45309' }}>Safety: {eq.safetyNote}</Text>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
              {Object.keys(specs).map((k) => (
                <View key={k} style={{ marginRight: 6, marginBottom: 6 }}><Tag text={`${k}: ${String(specs[k])}`} color={T.main} bg={T.soft} /></View>
              ))}
            </View>
          </>
        )}
      </Sheet>
      {borrowFor && <BorrowDialog visible onClose={() => setBorrowFor(null)} initialEquipment={borrowFor} />}
    </View>
  );
}
