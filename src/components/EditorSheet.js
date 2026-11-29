import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius } from '../theme';
import { addDays, dayDiff, formatDate, formatDayMonth, formatTime, MONTHS_LONG } from '../dates';

function roundedSoon() {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
  return d;
}

function at(base, h, m) {
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
}

function quickPicks(now) {
  const tonight = at(now, 21, 0);
  const tomorrow9 = at(addDays(now, 1), 9, 0);
  const picks = [{ label: 'In 1 hour', date: new Date(now.getTime() + 3600000) }];
  picks.push(tonight > now
    ? { label: 'Tonight 9 PM', date: tonight }
    : { label: 'Tomorrow 9 PM', date: at(addDays(now, 1), 21, 0) });
  picks.push({ label: 'Tomorrow 9 AM', date: tomorrow9 });
  picks.push({ label: 'In a week', date: at(addDays(now, 7), 9, 0) });
  return picks;
}

export default function EditorSheet({ visible, initial, defaultType = 'once', onClose, onSave, onDelete, onDone, onSnooze }) {
  const insets = useSafeAreaInsets();
  const isEdit = !!initial;

  const [type, setType] = useState('once');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(roundedSoon());
  const [bday, setBday] = useState(new Date(2000, 0, 1));
  const [yearKnown, setYearKnown] = useState(false);
  const [bTime, setBTime] = useState(at(new Date(), 9, 0));
  const [picker, setPicker] = useState(null); // 'date' | 'time' | 'bday' | 'btime'
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setPicker(null);
    setError('');
    if (initial) {
      setType(initial.type);
      setTitle(initial.title);
      setNote(initial.note || '');
      if (initial.type === 'birthday') {
        setBday(new Date(initial.birthYear || 2000, initial.month, initial.day));
        setYearKnown(!!initial.birthYear);
        setBTime(at(new Date(), initial.hour, initial.minute));
      } else {
        setDate(new Date(initial.due));
      }
    } else {
      setType(defaultType);
      setTitle('');
      setNote('');
      setDate(roundedSoon());
      const t = new Date();
      setBday(new Date(2000, t.getMonth(), t.getDate()));
      setYearKnown(false);
      setBTime(at(t, 9, 0));
    }
  }, [visible, initial, defaultType]);

  const now = new Date();
  const picks = useMemo(() => quickPicks(new Date()), [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const applyPicked = (kind, d) => {
    if (!d) return;
    if (kind === 'date') {
      const x = new Date(date);
      x.setFullYear(d.getFullYear(), d.getMonth(), d.getDate());
      setDate(x);
    } else if (kind === 'time') {
      const x = new Date(date);
      x.setHours(d.getHours(), d.getMinutes(), 0, 0);
      setDate(x);
    } else if (kind === 'bday') {
      setBday(d);
    } else if (kind === 'btime') {
      setBTime(d);
    }
    setError('');
  };

  const save = () => {
    const name = title.trim();
    if (!name) {
      setError(type === 'birthday' ? 'Add their name.' : 'Give your reminder a title.');
      return;
    }
    if (type === 'once') {
      if (date <= new Date() && (!isEdit || date.getTime() !== new Date(initial.due).getTime())) {
        setError('Pick a time in the future.');
        return;
      }
      onSave({ type: 'once', title: name, note: note.trim(), due: date.toISOString() });
    } else {
      onSave({
        type: 'birthday',
        title: name,
        note: note.trim(),
        month: bday.getMonth(),
        day: bday.getDate(),
        birthYear: yearKnown ? bday.getFullYear() : null,
        hour: bTime.getHours(),
        minute: bTime.getMinutes(),
      });
    }
  };

  const pickerValue = picker === 'date' || picker === 'time' ? date : picker === 'bday' ? bday : bTime;
  const pickerMode = picker === 'date' || picker === 'bday' ? 'date' : 'time';

  const renderPicker = () => {
    if (!picker) return null;
    if (Platform.OS === 'android') {
      return (
        <DateTimePicker
          value={pickerValue}
          mode={pickerMode}
          is24Hour={false}
          minimumDate={picker === 'date' ? new Date() : undefined}
          maximumDate={picker === 'bday' ? new Date() : undefined}
          onChange={(e, d) => {
            const kind = picker;
            setPicker(null);
            if (e.type === 'set') applyPicked(kind, d);
          }}
        />
      );
    }
    return (
      <View style={styles.iosPicker}>
        <DateTimePicker
          value={pickerValue}
          mode={pickerMode}
          display="spinner"
          themeVariant="dark"
          textColor={colors.text}
          minimumDate={picker === 'date' ? new Date() : undefined}
          maximumDate={picker === 'bday' ? new Date() : undefined}
          onChange={(e, d) => applyPicked(picker, d)}
        />
        <Pressable onPress={() => setPicker(null)} style={styles.iosDone}>
          <Text style={styles.iosDoneText}>Done</Text>
        </Pressable>
      </View>
    );
  };

  const birthdayDue = initial?.type === 'birthday' ? new Date(initial.due) : null;
  const canWish = birthdayDue && dayDiff(birthdayDue, now) <= 0;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.kav}>
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
            <View style={styles.grabber} />

            <View style={styles.headerRow}>
              <Text style={styles.heading}>
                {isEdit ? (type === 'birthday' ? 'Birthday' : 'Reminder') : type === 'birthday' ? 'New birthday' : 'New reminder'}
              </Text>
              <Pressable onPress={onClose} hitSlop={12} style={styles.close}>
                <Ionicons name="close" size={20} color={colors.textDim} />
              </Pressable>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {!isEdit ? (
                <View style={styles.segment}>
                  {[
                    { key: 'once', label: 'Reminder', icon: 'notifications-outline' },
                    { key: 'birthday', label: 'Birthday', icon: 'gift-outline' },
                  ].map((s) => {
                    const active = type === s.key;
                    return (
                      <Pressable
                        key={s.key}
                        onPress={() => { setType(s.key); setError(''); setPicker(null); }}
                        style={[styles.segBtn, active && styles.segBtnActive]}
                      >
                        <Ionicons name={s.icon} size={15} color={active ? colors.gold : colors.textFaint} />
                        <Text style={[styles.segText, active && { color: colors.text }]}>{s.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              <Text style={styles.label}>{type === 'birthday' ? 'NAME' : 'WHAT TO REMEMBER'}</Text>
              <TextInput
                value={title}
                onChangeText={(t) => { setTitle(t); setError(''); }}
                placeholder={type === 'birthday' ? 'e.g. Rahul Sharma' : 'e.g. Pay electricity bill'}
                placeholderTextColor={colors.textFaint}
                style={styles.input}
                selectionColor={colors.gold}
                autoFocus={!isEdit}
                returnKeyType="next"
              />

              <Text style={styles.label}>NOTE (OPTIONAL)</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder={type === 'birthday' ? 'Gift ideas, how to wish…' : 'Any details…'}
                placeholderTextColor={colors.textFaint}
                style={[styles.input, styles.inputMulti]}
                selectionColor={colors.gold}
                multiline
              />

              {type === 'once' ? (
                <>
                  <Text style={styles.label}>WHEN</Text>
                  <View style={styles.pillRow}>
                    <Pressable onPress={() => setPicker(picker === 'date' ? null : 'date')} style={[styles.pill, picker === 'date' && styles.pillActive]}>
                      <Ionicons name="calendar-outline" size={16} color={colors.gold} />
                      <Text style={styles.pillText}>{formatDate(date, date.getFullYear() !== now.getFullYear())}</Text>
                    </Pressable>
                    <Pressable onPress={() => setPicker(picker === 'time' ? null : 'time')} style={[styles.pill, picker === 'time' && styles.pillActive]}>
                      <Ionicons name="time-outline" size={16} color={colors.gold} />
                      <Text style={styles.pillText}>{formatTime(date)}</Text>
                    </Pressable>
                  </View>
                  {(picker === 'date' || picker === 'time') && renderPicker()}
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
                    {picks.map((p) => (
                      <Pressable key={p.label} onPress={() => { setDate(p.date); setError(''); }} style={styles.chip}>
                        <Text style={styles.chipText}>{p.label}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                  <Text style={styles.hint}>
                    If you don’t mark it done, I’ll remind you every day at {formatTime(date)}.
                  </Text>
                </>
              ) : (
                <>
                  <Text style={styles.label}>BIRTHDAY</Text>
                  <View style={styles.pillRow}>
                    <Pressable onPress={() => setPicker(picker === 'bday' ? null : 'bday')} style={[styles.pill, picker === 'bday' && styles.pillActive]}>
                      <Ionicons name="gift-outline" size={16} color={colors.gold} />
                      <Text style={styles.pillText}>
                        {yearKnown ? `${bday.getDate()} ${MONTHS_LONG[bday.getMonth()]} ${bday.getFullYear()}` : formatDayMonth(bday.getDate(), bday.getMonth())}
                      </Text>
                    </Pressable>
                    <Pressable onPress={() => setPicker(picker === 'btime' ? null : 'btime')} style={[styles.pill, picker === 'btime' && styles.pillActive]}>
                      <Ionicons name="alarm-outline" size={16} color={colors.gold} />
                      <Text style={styles.pillText}>{formatTime(bTime)}</Text>
                    </Pressable>
                  </View>
                  {(picker === 'bday' || picker === 'btime') && renderPicker()}
                  <View style={styles.switchRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.switchTitle}>I know the birth year</Text>
                      <Text style={styles.switchSub}>Shows their age on the reminder</Text>
                    </View>
                    <Switch
                      value={yearKnown}
                      onValueChange={setYearKnown}
                      trackColor={{ false: colors.surface2, true: colors.goldDeep }}
                      thumbColor={yearKnown ? colors.goldBright : '#8a8780'}
                      ios_backgroundColor={colors.surface2}
                    />
                  </View>
                  <Text style={styles.hint}>
                    Repeats every year. On the day I’ll remind you at {formatTime(bTime)}, and daily after that until you mark it wished.
                  </Text>
                </>
              )}

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <Pressable onPress={save} style={({ pressed }) => [{ marginTop: 22 }, pressed && { opacity: 0.85 }]}>
                <LinearGradient colors={[colors.goldBright, colors.gold, colors.goldDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.saveBtn}>
                  <Text style={styles.saveText}>{isEdit ? 'Save changes' : type === 'birthday' ? 'Add birthday' : 'Set reminder'}</Text>
                </LinearGradient>
              </Pressable>

              {isEdit ? (
                <View style={styles.actions}>
                  {initial.type === 'once' ? (
                    <>
                      <ActionBtn icon="checkmark-circle-outline" label="Mark done" color={colors.success} onPress={() => onDone(initial.id)} />
                      <ActionBtn icon="moon-outline" label="Snooze 1 hr" color={colors.gold} onPress={() => onSnooze(initial.id)} />
                    </>
                  ) : canWish ? (
                    <ActionBtn icon="checkmark-circle-outline" label="Mark wished" color={colors.success} onPress={() => onDone(initial.id)} />
                  ) : null}
                  <ActionBtn icon="trash-outline" label="Delete" color={colors.danger} onPress={() => onDelete(initial.id)} />
                </View>
              ) : null}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function ActionBtn({ icon, label, color, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.actionBtn, pressed && { backgroundColor: colors.surface2 }]}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  kav: { width: '100%' },
  sheet: {
    backgroundColor: colors.bgRaised,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    paddingHorizontal: 22,
    paddingTop: 10,
    maxHeight: '92%',
  },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  heading: { color: colors.text, fontFamily: fonts.serif, fontSize: 26 },
  close: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },

  segment: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.md, padding: 4, marginBottom: 6 },
  segBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 12 },
  segBtnActive: { backgroundColor: colors.surface2, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.goldLine },
  segText: { color: colors.textFaint, marginLeft: 7, fontSize: 14, fontFamily: fonts.sansMedium, fontWeight: '600' },

  label: { color: colors.textFaint, fontSize: 11, letterSpacing: 1.8, fontWeight: '600', marginTop: 18, marginBottom: 8 },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 14 : 11,
  },
  inputMulti: { minHeight: 64, textAlignVertical: 'top' },

  pillRow: { flexDirection: 'row', gap: 10 },
  pill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  pillActive: { borderColor: colors.gold },
  pillText: { color: colors.text, fontSize: 15, marginLeft: 9, fontFamily: fonts.sansMedium, fontWeight: '500' },

  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.goldLine,
    backgroundColor: colors.goldSoft,
    marginRight: 8,
  },
  chipText: { color: colors.goldBright, fontSize: 13, fontWeight: '600' },

  hint: { color: colors.textFaint, fontSize: 12.5, lineHeight: 18, marginTop: 14 },
  error: { color: colors.danger, fontSize: 13.5, marginTop: 14 },

  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  switchTitle: { color: colors.text, fontSize: 14.5, fontWeight: '500' },
  switchSub: { color: colors.textFaint, fontSize: 12, marginTop: 2 },

  iosPicker: { backgroundColor: colors.surface, borderRadius: radius.md, marginTop: 10, overflow: 'hidden' },
  iosDone: { alignSelf: 'flex-end', paddingHorizontal: 18, paddingVertical: 10 },
  iosDoneText: { color: colors.gold, fontWeight: '600', fontSize: 15 },

  saveBtn: { borderRadius: radius.md, paddingVertical: 16, alignItems: 'center' },
  saveText: { color: '#1A1408', fontSize: 16, fontWeight: '700', letterSpacing: 0.4 },

  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, gap: 8 },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  actionText: { fontSize: 12.5, marginTop: 4, fontWeight: '600' },
});
