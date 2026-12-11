import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';

import { loadAll, saveLog, saveSettings, saveWeights } from './src/storage';
import { ensurePermission, scheduleAll } from './src/notifications';
import { blur, colors, ui } from './src/theme';
import TodayScreen from './src/screens/TodayScreen';
import WeightScreen from './src/screens/WeightScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import WebSettingsScreen from './src/screens/WebSettingsScreen';
import { registerServiceWorker } from './src/webpush';

const isWeb = Platform.OS === 'web';
const BACKGROUND = require('./assets/bg.jpg');

const TABS = [
  { key: 'today', label: "Aujourd'hui", icon: 'home' },
  { key: 'weight', label: 'Poids', icon: 'bar-chart-2' },
  { key: 'settings', label: 'Réglages', icon: 'sliders' },
];

function TabBar({ tab, setTab }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.tabWrap, { bottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none">
      <View style={styles.tabBar}>
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <Pressable key={t.key} onPress={() => setTab(t.key)} style={styles.tab} accessibilityLabel={t.label}>
              <View style={[styles.tabIcon, active && styles.tabIconActive]}>
                <Feather name={t.icon} size={19} color={active ? colors.accentInk : colors.textSoft} />
              </View>
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState(null);
  const [log, setLog] = useState({});
  const [weights, setWeights] = useState([]);
  const [tab, setTab] = useState('today');
  const [now, setNow] = useState(() => new Date());
  const loaded = useRef(false);

  // Chargement des données, puis (re)programmation des rappels à chaque ouverture.
  useEffect(() => {
    if (isWeb) registerServiceWorker();
    let alive = true;
    (async () => {
      const data = await loadAll();
      if (!alive) return;
      setSettings(data.settings);
      setLog(data.log);
      setWeights(data.weights);
      loaded.current = true;
      setReady(true);
      if (data.settings.notificationsOn && (await ensurePermission())) {
        await scheduleAll(data.settings);
      }
    })().catch((e) => console.warn('Init', e));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (loaded.current) saveLog(log);
  }, [log]);

  useEffect(() => {
    if (loaded.current) saveWeights(weights);
  }, [weights]);

  // Garde "maintenant" à jour (changement de jour, retour dans l'appli).
  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick, 60_000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && tick());
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, []);

  const saveAndSchedule = async (next) => {
    setSettings(next);
    await saveSettings(next);
    const granted = next.notificationsOn ? await ensurePermission() : false;
    const count = await scheduleAll({ ...next, notificationsOn: next.notificationsOn && granted });
    return { granted, count };
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <ImageBackground source={BACKGROUND} style={ui.fill} resizeMode="cover">
        <View style={styles.veil} />
        {!ready ? (
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : (
          <SafeAreaView style={{ flex: 1 }} edges={['top']}>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
              {tab === 'today' && (
                <TodayScreen settings={settings} log={log} setLog={setLog} weights={weights} now={now} go={setTab} />
              )}
              {tab === 'weight' && (
                <WeightScreen settings={settings} weights={weights} setWeights={setWeights} now={now} go={setTab} />
              )}
              {tab === 'settings' &&
                (isWeb ? (
                  <WebSettingsScreen settings={settings} onSave={saveAndSchedule} />
                ) : (
                  <SettingsScreen settings={settings} onSave={saveAndSchedule} />
                ))}
            </KeyboardAvoidingView>
            <TabBar tab={tab} setTab={setTab} />
          </SafeAreaView>
        )}
      </ImageBackground>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  veil: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(8, 12, 18, 0.22)' },
  tabWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  tabBar: {
    flexDirection: 'row',
    gap: 6,
    padding: 6,
    borderRadius: 999,
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.border,
    ...blur(28),
  },
  tab: { alignItems: 'center', width: 86, paddingVertical: 4, gap: 3 },
  tabIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  tabIconActive: { backgroundColor: colors.accent },
  tabLabel: { color: colors.muted, fontSize: 11, fontWeight: '500' },
  tabLabelActive: { color: colors.text },
});
