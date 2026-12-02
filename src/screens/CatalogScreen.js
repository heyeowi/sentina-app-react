import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { C, EquipImage, Field, Header, Page, Tag, roleTheme } from '../components/ui';
import { useApp } from '../context/AppContext';

export default function CatalogScreen({ nav }) {
  const { user, data } = useApp();
  const [q, setQ] = useState('');
  const theme = roleTheme(user.role, user.labName);

  const items = data.equipment.filter(
    (e) => !q.trim() || (e.name + e.modelCode + (e.category || '')).toLowerCase().includes(q.trim().toLowerCase())
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Header title={`${user.labName} • Equipment`} onBack={nav.pop} color={theme.primary} textColor="#fff" borderColor={theme.dark} />
      <Page bg={theme.bg}>
        <Field placeholder="Search equipment name, code, or purpose…" value={q} onChangeText={setQ} />
        {items.map((eq) => (
          <TouchableOpacity
            key={eq.id}
            onPress={() => nav.push('Detail', { id: eq.id })}
            activeOpacity={0.8}
            style={{
              backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 12,
              borderWidth: 1, borderColor: C.line,
            }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Tag text={eq.modelCode} color={theme.primary} bg={theme.badgeBg} />
              <Tag
                text={`${eq.availableStock}/${eq.totalStock}`}
                color={eq.availableStock > 0 ? C.green : C.red}
                bg={eq.availableStock > 0 ? '#DCFCE7' : '#FEE2E2'}
              />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <EquipImage path={eq.imagePath} size={52} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontWeight: '800', fontSize: 15, color: '#111827' }}>{eq.name}</Text>
                <Text style={{ color: eq.availableStock > 0 ? C.green : C.orange, fontSize: 12, fontWeight: '600', marginTop: 2 }}>
                  {eq.conditionStatus}
                  {eq.brokenStock > 0 ? ` • ${eq.brokenStock} broken` : ''}
                </Text>
              </View>
              <Text style={{ fontSize: 22, color: C.grey }}>›</Text>
            </View>
          </TouchableOpacity>
        ))}
        {items.length === 0 && <Text style={{ color: C.grey, textAlign: 'center', marginTop: 30 }}>No equipment found.</Text>}
      </Page>
    </View>
  );
}