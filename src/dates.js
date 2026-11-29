// Small, dependency-free date helpers (no Intl reliance, works on every Hermes build).

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DAY_MS = 24 * 60 * 60 * 1000;

export function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function isSameDay(a, b) {
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

/** Whole calendar days from `from` to `to` (negative if `to` is in the past). */
export function dayDiff(to, from = new Date()) {
  return Math.round((startOfDay(to) - startOfDay(from)) / DAY_MS);
}

export function isLeap(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

/** Birthday date in a given year; Feb 29 falls back to Feb 28 in non-leap years. */
export function birthdayInYear(year, month, day, hour, minute) {
  const safeDay = month === 1 && day === 29 && !isLeap(year) ? 28 : day;
  return new Date(year, month, safeDay, hour, minute, 0, 0);
}

/** The next occurrence of a birthday on or after the calendar day of `from`. */
export function nextBirthday(month, day, hour, minute, from = new Date()) {
  const y = from.getFullYear();
  const thisYear = birthdayInYear(y, month, day, hour, minute);
  if (startOfDay(thisYear) < startOfDay(from)) {
    return birthdayInYear(y + 1, month, day, hour, minute);
  }
  return thisYear;
}

/** After acknowledging a birthday, jump to the following one (never the same day again). */
export function birthdayAfter(item, now = new Date()) {
  const dayAfterDue = addDays(startOfDay(new Date(item.due)), 1);
  const from = dayAfterDue > now ? dayAfterDue : now;
  return nextBirthday(item.month, item.day, item.hour, item.minute, from);
}

export function pad(n) {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatTime(d) {
  const h = d.getHours();
  const m = d.getMinutes();
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)} ${suffix}`;
}

export function formatDate(d, withYear = false) {
  const base = `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return withYear ? `${base} ${d.getFullYear()}` : base;
}

export function formatDayMonth(day, month) {
  return `${day} ${MONTHS_LONG[month]}`;
}

/** "Today", "Tomorrow", "Yesterday", "Wed, 4 Dec" … */
export function dayLabel(d, now = new Date()) {
  const diff = dayDiff(d, now);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return formatDate(d, d.getFullYear() !== now.getFullYear());
}

export function whenLabel(d, now = new Date()) {
  return `${dayLabel(d, now)} · ${formatTime(d)}`;
}

/** Human "how late" string for overdue items. */
export function overdueLabel(d, now = new Date()) {
  const mins = Math.floor((now - d) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min overdue`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs > 1 ? 's' : ''} overdue`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? 's' : ''} overdue`;
}

export function inDaysLabel(d, now = new Date()) {
  const diff = dayDiff(d, now);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff < 0) return `${-diff} day${diff < -1 ? 's' : ''} ago`;
  if (diff < 7) return `In ${diff} days`;
  if (diff < 60) {
    const w = Math.round(diff / 7);
    return diff % 7 === 0 ? `In ${w} week${w > 1 ? 's' : ''}` : `In ${diff} days`;
  }
  const mo = Math.round(diff / 30);
  return `In ${mo} months`;
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function uid() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
