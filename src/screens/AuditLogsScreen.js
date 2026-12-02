import { useState } from 'react';
import { Text, View } from 'react-native';
import { C, Chips, Field, Header, Page, roleTheme } from '../components/ui';
import { useApp } from '../context/AppContext';
import { formatShortDate, isDelinquent } from '../lib/rules';

const colorFor = (t) => ({
  DELINQUENCY: '#C62828', CONDITION_ALERT: '#BF360C', CONDITION: '#BF360C', PAYMENT_WAIVER: '#6A1B9A',
  WAIVER_ACK: '#6A1B9A', PAYMENT_CONFIRMED: '#6A1B9A', RETURN: '#2E7D32', RETURN_STATUS: '#2E7D32',
}[t] || '#00796B');

export default function AuditLogsScreen({ nav }) {
  const { user, data } = useApp();
  const T = roleTheme(user.role);
  const [filter, setFilter] = useState('All');
  const [q, setQ] = useState('');

  const delinquent = data.borrows.filter(isDelinquent);
  const text = q.trim().toLowerCase();
  const logs = data.audit.filter((l) => {
    const okF = filter === 'All' ? true
      : filter === 'Delinquent' ? l.actionType === 'DELINQUENCY'
      : filter === 'Waivers' ? ['PAYMENT_WAIVER', 'WAIVER_ACK', 'PAYMENT_CONFIRMED', 'WAIVER'].includes(l.actionType)
      : ['CONDITION', 'CONDITION_ALERT'].includes(l.actionType);
    const okQ = !text || (l.summary || '').toLowerCase().includes(text) || (l.actorName || '').toLowerCase().includes(text) || (l.actionType || '').toLowerCase().includes(text);
    return okF && okQ;
  });

  return (
    <View style={{ flex: 1 }}>
      <Header title={`${user.labName} • Audit & Delinquency`} onBack={nav.pop} grad={T.grad} textColor="#fff" />
      <Page bg={T.bg}>
        {delinquent.length > 0 && (
          <View style={{ backgroundColor: '#FEE2E2', borderWidth: 1, borderColor: '#EF5350', borderRadius: 14, padding: 12, marginBottom: 12 }}>
            <Text style={{ color: '#B71C1C', fontWeight: '700', fontSize: 12.5 }}>
              Delinquent / Past-Due Items in {user.labName}:{' '}
              {delinquent.map((r) => `${r.borrowerName} (${r.quantity}x ${r.equipmentName}, Due ${formatShortDate(r.dueDate)})`).join(' • ')}
            </Text>
          </View>
        )}
        <Field placeholder="🔍  Search audit logs by borrower, item, or action..." value={q} onChangeText={setQ} />
        <Chips options={['All', 'Delinquent', 'Waivers', 'Conditions']} value={filter} onChange={setFilter} color={T.main} />
        {logs.length === 0 && <Text style={{ textAlign: 'center', color: C.grey, marginTop: 24 }}>No matching audit logs found.</Text>}
        {logs.map((l) => {
          const col = colorFor(l.actionType);
          return (
            <View key={l.id} style={{ backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: col + '40', padding: 12, marginBottom: 8, flexDirection: 'row' }}>
              <View style={{ backgroundColor: col + '1F', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start' }}>
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: col }}>{l.actionType}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ fontSize: 13, fontWeight: '600' }}>{l.summary}</Text>
                <Text style={{ fontSize: 11.5, color: C.grey, marginTop: 3 }}>{l.actorName} ({l.actorRole}) • {formatShortDate(l.timestamp)}</Text>
              </View>
            </View>
          );
        })}
      </Page>
    </View>
  );
}
