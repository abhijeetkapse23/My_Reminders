import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, radius } from '../theme';
import {
  dayDiff, formatDayMonth, formatTime, formatDate, inDaysLabel, overdueLabel, whenLabel,
} from '../dates';
import { CheckCircle, IconButton, Tag } from './ui';

function initials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return ((parts[0][0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

function CardShell({ children, onPress, accent }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.surface2 }]}
    >
      {accent ? <View style={[styles.accent, { backgroundColor: accent }]} /> : null}
      {children}
    </Pressable>
  );
}

export function ReminderCard({ item, now, onPress, onDone }) {
  const due = new Date(item.due);
  const overdue = due <= now;
  const snoozed = item.snoozedUntil && new Date(item.snoozedUntil) > now;
  const today = dayDiff(due, now) === 0;

  let meta;
  let metaColor = colors.textDim;
  if (snoozed) {
    meta = `Snoozed until ${formatTime(new Date(item.snoozedUntil))}`;
    metaColor = colors.gold;
  } else if (overdue) {
    meta = overdueLabel(due, now);
    metaColor = colors.danger;
  } else {
    meta = whenLabel(due, now);
    if (today) metaColor = colors.gold;
  }

  return (
    <CardShell onPress={onPress} accent={overdue && !snoozed ? colors.danger : today ? colors.gold : null}>
      <View style={styles.row}>
        <CheckCircle onPress={onDone} tone={overdue && !snoozed ? 'danger' : 'gold'} />
        <View style={styles.body}>
          <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
          {item.note ? <Text style={styles.note} numberOfLines={2}>{item.note}</Text> : null}
          <View style={styles.metaRow}>
            <Ionicons
              name={overdue && !snoozed ? 'alert-circle-outline' : snoozed ? 'moon-outline' : 'time-outline'}
              size={13}
              color={metaColor}
            />
            <Text style={[styles.meta, { color: metaColor }]}>{meta}</Text>
          </View>
          {overdue && !snoozed ? (
            <Text style={styles.subtle}>
              Was due {whenLabel(due, now)} · repeats daily until done
            </Text>
          ) : null}
        </View>
      </View>
    </CardShell>
  );
}

export function BirthdayCard({ item, now, onPress, onDone }) {
  const due = new Date(item.due);
  const diff = dayDiff(due, now);
  const pendingPast = diff < 0;
  const isToday = diff === 0;
  const age = item.birthYear ? due.getFullYear() - item.birthYear : null;

  return (
    <CardShell onPress={onPress} accent={pendingPast ? colors.danger : isToday ? colors.rose : null}>
      <View style={styles.row}>
        <LinearGradient
          colors={isToday || pendingPast ? [colors.rose, colors.goldDeep] : [colors.goldBright, colors.goldDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.avatarRing}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(item.title)}</Text>
          </View>
        </LinearGradient>

        <View style={styles.body}>
          <Text style={styles.nameSerif} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.note} numberOfLines={1}>
            {formatDayMonth(item.day, item.month)}
            {age != null && age > 0 ? ` · ${pendingPast ? 'turned' : 'turns'} ${age}` : ''}
          </Text>
          {pendingPast ? (
            <View style={{ marginTop: 8 }}>
              <Tag label={`Not wished yet · ${inDaysLabel(due, now)}`} tone="danger" icon="alert-circle-outline" />
            </View>
          ) : isToday ? (
            <View style={{ marginTop: 8 }}>
              <Tag label={`Today · reminder ${formatTime(due)}`} tone="rose" icon="gift-outline" />
            </View>
          ) : null}
        </View>

        {pendingPast || isToday ? (
          <CheckCircle onPress={onDone} tone={pendingPast ? 'danger' : 'rose'} />
        ) : (
          <View style={styles.countdown}>
            <Text style={styles.countNum}>{diff}</Text>
            <Text style={styles.countLabel}>{diff === 1 ? 'DAY' : 'DAYS'}</Text>
          </View>
        )}
      </View>
    </CardShell>
  );
}

export function HistoryCard({ entry, onRestore, onDelete }) {
  const completed = new Date(entry.completedAt);
  const isBirthday = entry.type === 'birthday';
  return (
    <View style={[styles.card, styles.historyCard]}>
      <View style={styles.row}>
        <View style={[styles.doneDot, isBirthday && { backgroundColor: colors.roseSoft, borderColor: colors.rose }]}>
          <Ionicons name={isBirthday ? 'gift' : 'checkmark'} size={13} color={isBirthday ? colors.rose : colors.success} />
        </View>
        <View style={styles.body}>
          <Text style={styles.historyTitle} numberOfLines={2}>
            {isBirthday ? `Wished ${entry.title}` : entry.title}
          </Text>
          {entry.note && !isBirthday ? <Text style={styles.note} numberOfLines={1}>{entry.note}</Text> : null}
          <Text style={styles.subtle}>
            Done {formatDate(completed, true)} · {formatTime(completed)}
          </Text>
          {isBirthday ? (
            <Text style={styles.subtle}>Birthday {new Date(entry.due).getFullYear()}</Text>
          ) : (
            <Text style={styles.subtle}>Was due {formatDate(new Date(entry.due), true)} · {formatTime(new Date(entry.due))}</Text>
          )}
        </View>
        <View style={styles.historyActions}>
          {!isBirthday ? (
            <IconButton name="arrow-undo-outline" size={16} onPress={onRestore} accessibilityLabel="Restore" style={styles.smallBtn} />
          ) : null}
          <IconButton name="trash-outline" size={16} onPress={onDelete} accessibilityLabel="Delete" style={styles.smallBtn} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 10,
    overflow: 'hidden',
  },
  accent: { position: 'absolute', left: 0, top: 16, bottom: 16, width: 3, borderRadius: 2 },
  row: { flexDirection: 'row', alignItems: 'center' },
  body: { flex: 1, marginLeft: 14, marginRight: 6 },
  title: { color: colors.text, fontSize: 16, fontFamily: fonts.sansMedium, fontWeight: '600', lineHeight: 22 },
  note: { color: colors.textDim, fontSize: 13.5, marginTop: 3, lineHeight: 19 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  meta: { fontSize: 12.5, marginLeft: 5, fontFamily: fonts.sansMedium, fontWeight: '500' },
  subtle: { color: colors.textFaint, fontSize: 12, marginTop: 4 },

  avatarRing: { width: 48, height: 48, borderRadius: 24, padding: 1.5 },
  avatar: {
    flex: 1,
    borderRadius: 23,
    backgroundColor: colors.bgRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.goldBright, fontFamily: fonts.serif, fontSize: 17, letterSpacing: 0.5 },
  nameSerif: { color: colors.text, fontFamily: fonts.serif, fontSize: 18 },

  countdown: { alignItems: 'center', minWidth: 44 },
  countNum: { color: colors.gold, fontFamily: fonts.serif, fontSize: 24, lineHeight: 28 },
  countLabel: { color: colors.textFaint, fontSize: 9.5, letterSpacing: 1.5, fontWeight: '600' },

  historyCard: { backgroundColor: colors.bgRaised },
  doneDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: colors.success,
  },
  historyTitle: { color: colors.textDim, fontSize: 15, fontFamily: fonts.sansMedium, fontWeight: '500' },
  historyActions: { flexDirection: 'row' },
  smallBtn: { width: 34, height: 34, borderRadius: 17, marginLeft: 6 },
});
