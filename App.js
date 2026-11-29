import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Animated, AppState, Linking, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import * as SystemUI from 'expo-system-ui';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, radius } from './src/theme';
import {
  birthdayAfter, dayDiff, greeting, MONTHS, nextBirthday, uid, WEEKDAYS,
} from './src/dates';
import {
  loadHandledResponses, loadHistory, loadItems, saveHandledResponses, saveHistory, saveItems,
} from './src/storage';
import {
  ACTION_DONE, ACTION_SNOOZE, getPermissionStatus, requestPermission, sendTestNotification,
  setupNotifications, syncNotifications,
} from './src/notifications';
import { BirthdayCard, HistoryCard, ReminderCard } from './src/components/Cards';
import EditorSheet from './src/components/EditorSheet';
import { EmptyState, IconButton, SectionLabel } from './src/components/ui';

SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});

const TABS = [
  { key: 'reminders', label: 'Reminders', icon: 'notifications-outline' },
  { key: 'birthdays', label: 'Birthdays', icon: 'gift-outline' },
  { key: 'history', label: 'History', icon: 'time-outline' },
];

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Home />
    </SafeAreaProvider>
  );
}

function Home() {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState([]);
  const [history, setHistory] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState('reminders');
  const [editor, setEditor] = useState({ visible: false, item: null, type: 'once' });
  const [permission, setPermission] = useState('granted');
  const [now, setNow] = useState(new Date());
  const [toast, setToast] = useState(null);

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const historyRef = useRef(history);
  historyRef.current = history;

  // ---------- boot ----------
  useEffect(() => {
    (async () => {
      const [i, h] = await Promise.all([loadItems(), loadHistory()]);
      setItems(i);
      setHistory(h);
      setLoaded(true);
      try {
        await setupNotifications();
        let status = await getPermissionStatus();
        if (status !== 'granted') status = await requestPermission();
        setPermission(status);
      } catch (e) {
        console.warn(e);
      }
    })();
  }, []);

  // ---------- persist + reschedule whenever items change ----------
  useEffect(() => {
    if (!loaded) return;
    saveItems(items);
    syncNotifications(items);
  }, [items, loaded]);

  useEffect(() => {
    if (loaded) saveHistory(history);
  }, [history, loaded]);

  // ---------- clock + foreground refresh ----------
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    const sub = AppState.addEventListener('change', async (s) => {
      if (s === 'active') {
        setNow(new Date());
        syncNotifications(itemsRef.current); // turns newly-overdue items into daily nags
        setPermission(await getPermissionStatus());
      }
    });
    const recv = Notifications.addNotificationReceivedListener(() => {
      setNow(new Date());
      setTimeout(() => syncNotifications(itemsRef.current), 1500);
    });
    return () => { clearInterval(t); sub.remove(); recv.remove(); };
  }, []);

  // ---------- toast ----------
  const toastAnim = useRef(new Animated.Value(0)).current;
  const toastTimer = useRef(null);
  const showToast = useCallback((message, undo) => {
    clearTimeout(toastTimer.current);
    setToast({ message, undo });
    Animated.spring(toastAnim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
    toastTimer.current = setTimeout(() => {
      Animated.timing(toastAnim, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setToast(null));
    }, 4500);
  }, [toastAnim]);

  const snapshotUndo = () => {
    const prevItems = itemsRef.current;
    const prevHistory = historyRef.current;
    return () => { setItems(prevItems); setHistory(prevHistory); };
  };

  // ---------- actions ----------
  const markDone = useCallback((id) => {
    const item = itemsRef.current.find((x) => x.id === id);
    if (!item) return;
    const undo = snapshotUndo();
    const completedAt = new Date().toISOString();
    setHistory((h) => [
      { id: uid(), itemId: item.id, type: item.type, title: item.title, note: item.note, due: item.due, completedAt },
      ...h,
    ]);
    if (item.type === 'birthday') {
      const next = birthdayAfter(item, new Date());
      setItems((list) => list.map((x) => (x.id === id ? { ...x, due: next.toISOString(), snoozedUntil: null } : x)));
      showToast(`🎂 Wished ${item.title}. See you next year!`, undo);
    } else {
      setItems((list) => list.filter((x) => x.id !== id));
      showToast('Done — moved to history', undo);
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setEditor((e) => (e.item?.id === id ? { ...e, visible: false } : e));
  }, [showToast]);

  const snooze = useCallback((id, minutes = 60) => {
    const until = new Date(Date.now() + minutes * 60000).toISOString();
    setItems((list) => list.map((x) => (x.id === id ? { ...x, snoozedUntil: until } : x)));
    setEditor((e) => (e.item?.id === id ? { ...e, visible: false } : e));
    showToast('Snoozed for 1 hour');
    Haptics.selectionAsync().catch(() => {});
  }, [showToast]);

  const deleteItem = useCallback((id) => {
    const item = itemsRef.current.find((x) => x.id === id);
    if (!item) return;
    const undo = snapshotUndo();
    setItems((list) => list.filter((x) => x.id !== id));
    setEditor((e) => ({ ...e, visible: false }));
    showToast('Deleted', undo);
  }, [showToast]);

  const saveFromEditor = useCallback((data) => {
    const existing = editor.item;
    let record;
    if (data.type === 'birthday') {
      const due = nextBirthday(data.month, data.day, data.hour, data.minute, new Date());
      record = { ...data, due: due.toISOString() };
    } else {
      record = { ...data };
    }
    if (existing) {
      setItems((list) => list.map((x) => (x.id === existing.id
        ? { ...x, ...record, snoozedUntil: record.due !== x.due ? null : x.snoozedUntil }
        : x)));
      showToast('Saved');
    } else {
      setItems((list) => [...list, { id: uid(), createdAt: new Date().toISOString(), snoozedUntil: null, ...record }]);
      setTab(data.type === 'birthday' ? 'birthdays' : 'reminders');
      showToast(data.type === 'birthday' ? `🎂 ${data.title}'s birthday added` : 'Reminder set');
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setEditor((e) => ({ ...e, visible: false }));
  }, [editor.item, showToast]);

  const restoreHistory = useCallback((entry) => {
    const undo = snapshotUndo();
    setHistory((h) => h.filter((x) => x.id !== entry.id));
    setItems((list) => [...list, {
      id: entry.itemId || uid(), type: 'once', title: entry.title, note: entry.note || '',
      due: entry.due, createdAt: new Date().toISOString(), snoozedUntil: null,
    }]);
    showToast('Restored to reminders', undo);
  }, [showToast]);

  const deleteHistory = useCallback((entry) => {
    const undo = snapshotUndo();
    setHistory((h) => h.filter((x) => x.id !== entry.id));
    showToast('Removed from history', undo);
  }, [showToast]);

  const clearHistory = () => {
    Alert.alert('Clear history?', 'All completed entries will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => setHistory([]) },
    ]);
  };

  // ---------- notification taps & action buttons ----------
  const lastResponse = Notifications.useLastNotificationResponse();
  const handled = useRef(null);
  useEffect(() => {
    if (!loaded || !lastResponse) return;
    (async () => {
      if (!handled.current) handled.current = await loadHandledResponses();
      const n = lastResponse.notification;
      const key = `${n.request.identifier}:${n.date}:${lastResponse.actionIdentifier}`;
      if (handled.current.includes(key)) return;
      handled.current = [...handled.current, key];
      saveHandledResponses(handled.current);

      const itemId = n.request.content.data?.itemId;
      const item = itemsRef.current.find((x) => x.id === itemId);
      if (!item) return;
      if (lastResponse.actionIdentifier === ACTION_DONE) {
        markDone(itemId);
      } else if (lastResponse.actionIdentifier === ACTION_SNOOZE) {
        snooze(itemId, 60);
      } else {
        setTab(item.type === 'birthday' ? 'birthdays' : 'reminders');
        setEditor({ visible: true, item, type: item.type });
      }
    })();
  }, [lastResponse, loaded, markDone, snooze]);

  // ---------- derived lists ----------
  const { overdue, today, upcoming, birthdays, counts } = useMemo(() => {
    const once = items.filter((x) => x.type === 'once').sort((a, b) => new Date(a.due) - new Date(b.due));
    const od = once.filter((x) => new Date(x.due) <= now);
    const td = once.filter((x) => new Date(x.due) > now && dayDiff(new Date(x.due), now) === 0);
    const up = once.filter((x) => new Date(x.due) > now && dayDiff(new Date(x.due), now) > 0);
    const bd = items.filter((x) => x.type === 'birthday').sort((a, b) => new Date(a.due) - new Date(b.due));
    const bdPending = bd.filter((x) => dayDiff(new Date(x.due), now) <= 0).length;
    return {
      overdue: od, today: td, upcoming: up, birthdays: bd,
      counts: { reminders: once.length, birthdays: bd.length, history: history.length, overdue: od.length, bdPending },
    };
  }, [items, history.length, now]);

  const openNew = (type) => setEditor({ visible: true, item: null, type });
  const openEdit = (item) => setEditor({ visible: true, item, type: item.type });

  const onBell = async () => {
    let status = await getPermissionStatus();
    if (status !== 'granted') status = await requestPermission();
    setPermission(status);
    if (status === 'granted') {
      await sendTestNotification();
      showToast('Test notification sent');
    } else {
      Linking.openSettings();
    }
  };

  const summary = [
    counts.overdue ? `${counts.overdue} overdue` : null,
    today.length ? `${today.length} later today` : null,
    upcoming.length ? `${upcoming.length} upcoming` : null,
  ].filter(Boolean).join('  ·  ') || 'Nothing pending — enjoy the calm.';

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['rgba(214,179,112,0.10)', 'rgba(214,179,112,0.0)']}
        style={[styles.glow, { height: 260 + insets.top }]}
        pointerEvents="none"
      />

      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + 120, paddingHorizontal: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerTop}>
          <Text style={styles.kicker}>
            {greeting(now).toUpperCase()}  ·  {WEEKDAYS[now.getDay()].toUpperCase()} {now.getDate()} {MONTHS[now.getMonth()].toUpperCase()}
          </Text>
          <IconButton
            name={permission === 'granted' ? 'notifications-outline' : 'notifications-off-outline'}
            color={permission === 'granted' ? colors.gold : colors.danger}
            onPress={onBell}
            accessibilityLabel="Send test notification"
          />
        </View>
        <Text style={styles.title}>My Reminders</Text>
        <Text style={styles.summary}>{summary}</Text>

        {permission !== 'granted' ? (
          <Pressable onPress={onBell} style={styles.permBanner}>
            <Ionicons name="notifications-off-outline" size={20} color={colors.danger} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.permTitle}>Notifications are off</Text>
              <Text style={styles.permSub}>Tap to allow, or I can’t remind you on time.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
          </Pressable>
        ) : null}

        {/* Tabs */}
        <View style={styles.tabs}>
          {TABS.map((t) => {
            const active = tab === t.key;
            const badge = t.key === 'reminders' ? counts.overdue : t.key === 'birthdays' ? counts.bdPending : 0;
            return (
              <Pressable
                key={t.key}
                onPress={() => { setTab(t.key); Haptics.selectionAsync().catch(() => {}); }}
                style={[styles.tab, active && styles.tabActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
                {badge ? (
                  <View style={styles.badge}><Text style={styles.badgeText}>{badge}</Text></View>
                ) : (
                  <Text style={[styles.tabCount, active && { color: colors.gold }]}>{counts[t.key] || ''}</Text>
                )}
              </Pressable>
            );
          })}
        </View>

        {/* Content */}
        {tab === 'reminders' ? (
          counts.reminders === 0 ? (
            <EmptyState icon="notifications-outline" title="A clear mind" subtitle="Tap the + button to note something and choose when I should remind you." />
          ) : (
            <>
              {overdue.length ? (
                <>
                  <SectionLabel tone="danger" count={overdue.length}>NEEDS ATTENTION</SectionLabel>
                  {overdue.map((it) => <ReminderCard key={it.id} item={it} now={now} onPress={() => openEdit(it)} onDone={() => markDone(it.id)} />)}
                </>
              ) : null}
              {today.length ? (
                <>
                  <SectionLabel tone="gold" count={today.length}>TODAY</SectionLabel>
                  {today.map((it) => <ReminderCard key={it.id} item={it} now={now} onPress={() => openEdit(it)} onDone={() => markDone(it.id)} />)}
                </>
              ) : null}
              {upcoming.length ? (
                <>
                  <SectionLabel count={upcoming.length}>UPCOMING</SectionLabel>
                  {upcoming.map((it) => <ReminderCard key={it.id} item={it} now={now} onPress={() => openEdit(it)} onDone={() => markDone(it.id)} />)}
                </>
              ) : null}
            </>
          )
        ) : null}

        {tab === 'birthdays' ? (
          birthdays.length === 0 ? (
            <EmptyState icon="gift-outline" title="Never miss a birthday" subtitle="Add friends and family once — I’ll remind you every year on their day." />
          ) : (
            <>
              <SectionLabel tone="gold">NEXT UP</SectionLabel>
              {birthdays.map((it) => <BirthdayCard key={it.id} item={it} now={now} onPress={() => openEdit(it)} onDone={() => markDone(it.id)} />)}
            </>
          )
        ) : null}

        {tab === 'history' ? (
          history.length === 0 ? (
            <EmptyState icon="checkmark-done-outline" title="Nothing here yet" subtitle="When you mark something done, it’s kept here as a quiet record." />
          ) : (
            <>
              <View style={styles.historyHead}>
                <SectionLabel count={history.length}>COMPLETED</SectionLabel>
              </View>
              {history.map((h) => (
                <HistoryCard key={h.id} entry={h} onRestore={() => restoreHistory(h)} onDelete={() => deleteHistory(h)} />
              ))}
              <Pressable onPress={clearHistory} style={styles.clearBtn}>
                <Text style={styles.clearText}>Clear history</Text>
              </Pressable>
            </>
          )
        ) : null}
      </ScrollView>

      {/* Floating add button */}
      <Pressable
        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); openNew(tab === 'birthdays' ? 'birthday' : 'once'); }}
        style={({ pressed }) => [styles.fabWrap, { bottom: insets.bottom + 24 }, pressed && { transform: [{ scale: 0.95 }] }]}
        accessibilityLabel="Add"
      >
        <LinearGradient colors={[colors.goldBright, colors.gold, colors.goldDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fab}>
          <Ionicons name="add" size={30} color="#1A1408" />
        </LinearGradient>
      </Pressable>

      {/* Toast */}
      {toast ? (
        <Animated.View
          style={[
            styles.toast,
            { bottom: insets.bottom + 104 },
            { opacity: toastAnim, transform: [{ translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] },
          ]}
        >
          <Text style={styles.toastText} numberOfLines={2}>{toast.message}</Text>
          {toast.undo ? (
            <Pressable
              hitSlop={10}
              onPress={() => {
                toast.undo();
                clearTimeout(toastTimer.current);
                Animated.timing(toastAnim, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setToast(null));
              }}
            >
              <Text style={styles.toastUndo}>UNDO</Text>
            </Pressable>
          ) : null}
        </Animated.View>
      ) : null}

      <EditorSheet
        visible={editor.visible}
        initial={editor.item}
        defaultType={editor.type}
        onClose={() => setEditor((e) => ({ ...e, visible: false }))}
        onSave={saveFromEditor}
        onDelete={deleteItem}
        onDone={markDone}
        onSnooze={(id) => snooze(id, 60)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  glow: { position: 'absolute', top: 0, left: 0, right: 0 },

  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { color: colors.gold, fontSize: 11, letterSpacing: 2.2, fontWeight: '600' },
  title: { color: colors.text, fontFamily: fonts.serif, fontSize: 38, marginTop: 6, letterSpacing: 0.2 },
  summary: { color: colors.textDim, fontSize: 14, marginTop: 6 },

  permBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.dangerSoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.danger,
  },
  permTitle: { color: colors.text, fontWeight: '600', fontSize: 14.5 },
  permSub: { color: colors.textDim, fontSize: 12.5, marginTop: 2 },

  tabs: {
    flexDirection: 'row',
    marginTop: 22,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 12 },
  tabActive: { backgroundColor: colors.surface2, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.goldLine },
  tabText: { color: colors.textFaint, fontSize: 13.5, fontWeight: '600' },
  tabTextActive: { color: colors.text },
  tabCount: { color: colors.textFaint, fontSize: 12, marginLeft: 6, fontWeight: '600' },
  badge: {
    marginLeft: 6,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.bg, fontSize: 11, fontWeight: '700' },

  historyHead: {},
  clearBtn: { alignSelf: 'center', marginTop: 14, padding: 10 },
  clearText: { color: colors.textFaint, fontSize: 13, letterSpacing: 0.5 },

  fabWrap: {
    position: 'absolute',
    right: 22,
    shadowColor: colors.gold,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
    borderRadius: 32,
  },
  fab: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },

  toast: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface2,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.goldLine,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
  toastText: { flex: 1, color: colors.text, fontSize: 14 },
  toastUndo: { color: colors.gold, fontWeight: '700', letterSpacing: 1.2, fontSize: 13, marginLeft: 14 },
});
