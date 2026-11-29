import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { addDays, startOfDay, formatTime } from './dates';
import { colors } from './theme';

export const CHANNEL_ID = 'reminders';
export const CATEGORY_ID = 'reminder-actions';
export const ACTION_DONE = 'MARK_DONE';
export const ACTION_SNOOZE = 'SNOOZE_1H';

/** Follow-up nags scheduled ahead for a future item (covers days when the app isn't opened). */
const NAGS_AHEAD = 4;
/** iOS keeps at most 64 pending local notifications; stay safely under. */
const MAX_SCHEDULED = 60;

// Show notifications even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function setupNotifications() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 200, 250],
      lightColor: colors.gold,
      sound: 'default',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      enableVibrate: true,
    });
  }
  await Notifications.setNotificationCategoryAsync(CATEGORY_ID, [
    { identifier: ACTION_DONE, buttonTitle: '✓ Mark done', options: { opensAppToForeground: true } },
    { identifier: ACTION_SNOOZE, buttonTitle: 'Snooze 1 hr', options: { opensAppToForeground: true } },
  ]);
}

/** Returns 'granted' | 'denied' | 'undetermined'. */
export async function getPermissionStatus() {
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

export async function requestPermission() {
  const { status } = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return status;
}

function contentFor(item, kind) {
  const isBirthday = item.type === 'birthday';
  let title;
  let body;

  if (isBirthday) {
    const dueYear = new Date(item.due).getFullYear();
    const age = item.birthYear ? dueYear - item.birthYear : null;
    if (kind === 'first') {
      title = `🎂 ${item.title}'s birthday today`;
      body = age ? `Turning ${age}. Don't forget to wish them!` : "Don't forget to wish them!";
    } else {
      title = `🎂 Did you wish ${item.title}?`;
      body = 'Mark it done once you have — otherwise I’ll keep reminding you daily.';
    }
  } else if (kind === 'first') {
    title = `🔔 ${item.title}`;
    body = item.note?.trim() || `Reminder set for ${formatTime(new Date(item.due))}`;
  } else {
    title = `⏳ Still pending: ${item.title}`;
    body = item.note?.trim()
      ? `${item.note.trim()}\nMark done to stop the daily reminder.`
      : 'Mark it done to stop the daily reminder.';
  }

  return {
    title,
    body,
    sound: 'default',
    data: { itemId: item.id },
    categoryIdentifier: CATEGORY_ID,
    color: colors.gold,
    priority: Notifications.AndroidNotificationPriority.MAX,
  };
}

function plan(items, now) {
  const entries = [];

  for (const item of items) {
    const due = new Date(item.due);
    const snooze = item.snoozedUntil ? new Date(item.snoozedUntil) : null;
    const first = snooze && snooze > now && snooze > due ? snooze : due;
    const hour = due.getHours();
    const minute = due.getMinutes();

    if (first > now) {
      // Upcoming (or snoozed): fire once, then pre-schedule a few daily nags in case it's ignored.
      entries.push({ sortAt: first, trigger: { kind: 'date', date: first }, content: contentFor(item, 'first') });
      for (let k = 1; k <= NAGS_AHEAD; k++) {
        const d = addDays(startOfDay(first), k);
        d.setHours(hour, minute, 0, 0);
        entries.push({ sortAt: d, trigger: { kind: 'date', date: d }, content: contentFor(item, 'nag') });
      }
    } else {
      // Overdue and not acknowledged: repeat every day at the original time until marked done.
      const next = new Date(now);
      next.setHours(hour, minute, 0, 0);
      if (next <= now) next.setDate(next.getDate() + 1);
      entries.push({ sortAt: next, trigger: { kind: 'daily', hour, minute }, content: contentFor(item, 'nag') });
    }
  }

  entries.sort((a, b) => a.sortAt - b.sortAt);
  return entries.slice(0, MAX_SCHEDULED);
}

function toTrigger(t) {
  const channel = Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {};
  if (t.kind === 'daily') {
    return { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: t.hour, minute: t.minute, ...channel };
  }
  return { type: Notifications.SchedulableTriggerInputTypes.DATE, date: t.date, ...channel };
}

let queue = Promise.resolve();

/**
 * Rebuilds every scheduled notification from the current list of active items.
 * Calls are serialized so rapid edits never interleave.
 */
export function syncNotifications(items) {
  queue = queue
    .then(async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      const entries = plan(items, new Date());
      for (const e of entries) {
        await Notifications.scheduleNotificationAsync({ content: e.content, trigger: toTrigger(e.trigger) });
      }
    })
    .catch((e) => console.warn('[notifications] sync failed', e));
  return queue;
}

export async function sendTestNotification() {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '✨ My Reminders is ready',
      body: 'Notifications are working. You’re all set.',
      sound: 'default',
      color: colors.gold,
    },
    // Shown immediately.
    trigger: Platform.OS === 'android' ? { channelId: CHANNEL_ID } : null,
  });
}
