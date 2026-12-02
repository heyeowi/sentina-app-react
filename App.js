import { useEffect, useState } from 'react';
import { ActivityIndicator, StatusBar, Text, View } from 'react-native';
import { C, Toast } from './src/components/ui';
import { AppProvider, useApp } from './src/context/AppContext';
import AuditLogsScreen from './src/screens/AuditLogsScreen';
import CatalogScreen from './src/screens/CatalogScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import DetailScreen from './src/screens/DetailScreen';
import LoginScreen from './src/screens/LoginScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';

function Root() {
  const { user, booting, toastMsg } = useApp();
  const [stack, setStack] = useState([{ name: 'Dashboard' }]);

  // go back to the dashboard whenever someone logs in or out
  useEffect(() => { setStack([{ name: 'Dashboard' }]); }, [user && user.id]);

  const nav = {
    push: (name, params = {}) => setStack((s) => [...s, { name, ...params }]),
    pop: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)),
  };

  if (booting) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}>
        <ActivityIndicator size="large" color={C.blue} />
        <Text style={{ marginTop: 10, color: C.grey }}>Loading…</Text>
      </View>
    );
  }

  let screen;
  if (!user) {
    screen = <LoginScreen />;
  } else {
    const top = stack[stack.length - 1];
    switch (top.name) {
      case 'Catalog': screen = <CatalogScreen nav={nav} />; break;
      case 'Detail': screen = <DetailScreen nav={nav} id={top.id} />; break;
      case 'Notifications': screen = <NotificationsScreen nav={nav} />; break;
      case 'Audit': screen = <AuditLogsScreen nav={nav} />; break;
      default: screen = <DashboardScreen nav={nav} />;
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="dark-content" />
      {screen}
      <Toast msg={toastMsg} />
    </View>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Root />
    </AppProvider>
  );
}