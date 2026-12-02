// screens/NotificationsScreen.js
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Btn, C, Header, Page, roleTheme } from '../components/ui';
import WaiverDialog from '../components/WaiverDialog';
import { useApp } from '../context/AppContext';
import { markNotificationsRead } from '../lib/actions';
import { formatShortDate, notifIsForUser, recordMatchesFaculty } from '../lib/rules';

export default function NotificationsScreen({ nav }) {
  const { user, data, run } = useApp();
  const [waiver, setWaiver] = useState(null);
  const theme = roleTheme(user.role, user.labName);
  const list = data.notifications.filter((n) => notifIsForUser(n, user));

  const findWaiver = (n) => {
    if (user.role !== 'Faculty') return null;
    return data.borrows.find((r) =>
      r.waiverStatus === 'Pending Prof Waiver' && recordMatchesFaculty(r, user) && (n.message || '').startsWith(r.borrowerName)) || null;
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Header
        title="Notifications"
        onBack={nav.pop}
        color={theme.primary}
        textColor="#fff"
        borderColor={theme.dark}
        right={list.some((n) => !n.isRead) ? (
          <Text
            onPress={() => run(() => markNotificationsRead(list.filter((n) => !n.isRead).map((n) => n.id)))}
            style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>
            Mark all read
          </Text>
        ) : null}
      />
      <Page bg={theme.bg}>
        {list.length === 0 && <Text style={{ textAlign: 'center', color: C.grey, marginTop: 40 }}>🔔{'\n'}No notifications yet.</Text>}
        {list.map((n) => {
          const w = findWaiver(n);
          return (
            <View key={n.id} style={{ backgroundColor: n.isRead ? '#fff' : theme.soft, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14, marginBottom: 12 }}>
              <View style={{ flexDirection: 'row' }}>
                <Text style={{ flex: 1, fontWeight: '800', fontSize: 15 }}>{n.title}</Text>
                <Text style={{ color: C.grey, fontSize: 12 }}>{formatShortDate(n.createdAt)}</Text>
              </View>
              <Text style={{ marginTop: 6, fontSize: 13, lineHeight: 18 }}>{n.message}</Text>
              {w && (
                <View style={{ alignItems: 'flex-end', marginTop: 10 }}>
                  <Btn small title="Review Waiver" color={theme.primary} onPress={() => { run(() => markNotificationsRead([n.id])); setWaiver(w); }} />
                </View>
              )}
            </View>
          );
        })}
      </Page>
      <WaiverDialog visible={!!waiver} record={waiver} onClose={() => setWaiver(null)} />
    </View>
  );
}