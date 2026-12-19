import { useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import {
  formatLocalDate,
  formatMinutes,
  type TimesheetDraft,
  type TimesheetEntry,
  validateDraft,
} from '../domain/timesheet';
import { colors, common } from '../theme';
import { DateTimeField } from './DateTimeField';

type Props = {
  canSubmit: boolean;
  onSave: (entry: Omit<TimesheetEntry, 'id' | 'status' | 'createdAt'>) => Promise<void>;
};

function newDraft(): TimesheetDraft {
  return { date: formatLocalDate(new Date()), startTime: '', endTime: '', breakMinutes: '0', note: '' };
}

export function TimesheetForm({ canSubmit, onSave }: Props) {
  const [draft, setDraft] = useState(newDraft);
  const [attempted, setAttempted] = useState(false);
  const [breakBlurred, setBreakBlurred] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);
  const pendingSave = useRef(false);
  const lastSavedDraft = useRef<TimesheetDraft | null>(null);
  const { width, fontScale } = useWindowDimensions();
  const stackTimeFields = width < 360 || fontScale > 1.25;

  const result = validateDraft(draft);
  const breakError = attempted || breakBlurred ? result.errors.breakMinutes : undefined;
  const endError = attempted || draft.endTime ? result.errors.endTime : undefined;
  const buttonDisabled = !canSubmit || saving;

  function change(field: keyof TimesheetDraft, value: string) {
    setDraft(previous => ({ ...previous, [field]: value }));
    setFeedback(null);
  }

  async function submit() {
    if (!canSubmit || pendingSave.current || lastSavedDraft.current === draft) return;

    Keyboard.dismiss();
    setAttempted(true);
    if (result.workedMinutes === null) {
      const firstError = Object.values(result.errors)[0];
      if (firstError) AccessibilityInfo.announceForAccessibility(firstError);
      return;
    }

    // Block a second tap before React has had a chance to disable the button.
    pendingSave.current = true;
    setSaving(true);
    setFeedback(null);
    try {
      const note = draft.note.trim();
      await onSave({
        date: draft.date,
        startTime: draft.startTime,
        endTime: draft.endTime,
        breakMinutes: result.breakMinutes,
        workedMinutes: result.workedMinutes,
        note: note || undefined,
      });
      // The previous press handler can still run until React renders the reset form.
      lastSavedDraft.current = draft;
      setDraft(newDraft());
      setAttempted(false);
      setBreakBlurred(false);
      showFeedback('Timesheet submitted.', false);
    } catch {
      showFeedback('Could not save your timesheet. Your inputs are still here. Try submitting again.', true);
    } finally {
      pendingSave.current = false;
      setSaving(false);
    }
  }

  function showFeedback(text: string, error: boolean) {
    setFeedback({ text, error });
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(text);
  }

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={common.heading}>New entry</Text>
      <View style={[common.card, styles.card]}>
        <DateTimeField
          label="Work date"
          mode="date"
          value={draft.date}
          error={attempted ? result.errors.date : undefined}
          disabled={saving}
          onChange={value => change('date', value)}
        />
        <View style={[styles.timeFields, stackTimeFields && styles.stacked]}>
          <View style={!stackTimeFields && styles.timeField}>
            <DateTimeField
              label="Start time"
              mode="time"
              value={draft.startTime}
              error={attempted ? result.errors.startTime : undefined}
              disabled={saving}
              onChange={value => change('startTime', value)}
            />
          </View>
          <View style={!stackTimeFields && styles.timeField}>
            <DateTimeField
              label="End time"
              mode="time"
              value={draft.endTime}
              suggestedTime="17:00"
              error={endError}
              disabled={saving}
              onChange={value => change('endTime', value)}
            />
          </View>
        </View>
        <View style={styles.inputGroup}>
          <Text style={common.label}>Unpaid break (minutes)</Text>
          <TextInput
            accessibilityLabel="Unpaid break (minutes)"
            accessibilityHint={breakError ?? 'Use 0 if you had no break.'}
            editable={!saving}
            inputMode="numeric"
            returnKeyType="done"
            value={draft.breakMinutes}
            onChangeText={value => change('breakMinutes', value)}
            onBlur={() => setBreakBlurred(true)}
            style={[common.field, styles.input, breakError && common.invalidField]}
          />
          {breakError ? (
            <Text style={common.error} accessibilityLiveRegion="polite">{breakError}</Text>
          ) : null}
        </View>
        <View style={styles.inputGroup}>
          <Text style={common.label}>Note <Text style={common.muted}>(optional)</Text></Text>
          <TextInput
            accessibilityLabel="Note (optional)"
            editable={!saving}
            multiline
            value={draft.note}
            onChangeText={value => change('note', value)}
            style={[common.field, styles.input, styles.note]}
          />
        </View>

        <View style={styles.preview}>
          <Text style={common.label}>Worked time</Text>
          <Text accessibilityLiveRegion="polite" style={styles.duration}>
            {result.workedMinutes === null ? '—' : formatMinutes(result.workedMinutes)}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: buttonDisabled, busy: saving }}
          disabled={buttonDisabled}
          onPress={submit}
          style={({ pressed }) => [
            styles.button,
            pressed && styles.pressed,
            buttonDisabled && styles.disabled,
          ]}
        >
          <Text style={[styles.buttonText, buttonDisabled && styles.disabledText]}>
            {saving ? 'Saving…' : 'Submit timesheet'}
          </Text>
        </Pressable>
        {feedback ? (
          <Text
            accessibilityLiveRegion="polite"
            style={feedback.error ? common.error : styles.confirmation}
          >
            {feedback.text}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  card: { gap: 14 },
  timeFields: { flexDirection: 'row', gap: 12 },
  timeField: { flex: 1 },
  stacked: { flexDirection: 'column' },
  inputGroup: { gap: 6 },
  input: { color: colors.text, fontSize: 16 },
  note: { minHeight: 56, textAlignVertical: 'top' },
  preview: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.tint,
    borderRadius: 12,
    borderCurve: 'continuous',
    padding: 12,
    gap: 8,
  },
  duration: { color: colors.primary, fontSize: 19, fontWeight: '700', fontVariant: ['tabular-nums'] },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    borderCurve: 'continuous',
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  pressed: { backgroundColor: '#10583F' },
  disabled: { backgroundColor: colors.disabled },
  buttonText: { color: colors.surface, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  disabledText: { color: colors.text },
  confirmation: { color: colors.primary, fontSize: 14, fontWeight: '600' },
});
