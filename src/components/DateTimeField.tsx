import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Keyboard, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { displayDate, formatLocalDate, parseLocalDate } from '../domain/timesheet';
import { createThemedStyles, useTheme } from '../theme';
import { TimeIcon } from './TimeIcon';

type Props = {
  label: string;
  mode: 'date' | 'time';
  value: string;
  onChange: (value: string) => void;
  suggestedTime?: string;
  error?: string;
  disabled: boolean;
};

export function DateTimeField({ label, mode, value, onChange, suggestedTime = '09:00', error, disabled }: Props) {
  const { colors, common, scheme } = useTheme();
  const styles = fieldStyles[scheme];
  const [selection, setSelection] = useState<Date | null>(null);
  const workDate = mode === 'date' ? parseLocalDate(value) : null;
  const displayValue = mode === 'date' ? displayDate(value, true) : value;
  const placeholder = mode === 'date' ? 'Select date' : 'Select time';

  function confirm(selected: Date) {
    if (mode === 'date') {
      onChange(formatLocalDate(selected));
    } else {
      const hour = String(selected.getHours()).padStart(2, '0');
      const minute = String(selected.getMinutes()).padStart(2, '0');
      onChange(`${hour}:${minute}`);
    }
    setSelection(null);
  }

  function openPicker() {
    Keyboard.dismiss();
    let initial = workDate ?? new Date();
    if (mode === 'time') {
      const [hours, minutes] = (value || suggestedTime).split(':').map(Number);
      // Time-of-day selection is independent of the shift date and its DST changes.
      initial = new Date(2000, 0, 15, hours, minutes);
    }

    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        mode,
        value: initial,
        is24Hour: true,
        onValueChange: (_event, selected) => confirm(selected),
      });
    } else {
      setSelection(initial);
    }
  }

  return (
    <View style={styles.group}>
      <Text style={common.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${displayValue || placeholder}`}
        accessibilityHint={error}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={openPicker}
        style={({ pressed }) => [
          common.field, styles.control, error && common.invalidField, pressed && styles.pressed,
        ]}
      >
        <Text style={[styles.value, !displayValue && common.muted]}>
          {displayValue || placeholder}
        </Text>
        <TimeIcon kind={mode === 'date' ? 'calendar' : 'clock'} color={colors.muted} />
      </Pressable>
      {error ? <Text style={common.error} accessibilityLiveRegion="polite">{error}</Text> : null}

      {Platform.OS === 'ios' && selection ? (
        <Modal transparent onRequestClose={() => setSelection(null)}>
          <SafeAreaView style={styles.backdrop}>
            <View style={[common.card, styles.sheet]} accessibilityViewIsModal>
              <Text style={common.heading} accessibilityRole="header">{label}</Text>
              <DateTimePicker
                accessibilityLabel={label}
                display="spinner"
                themeVariant={scheme}
                mode={mode}
                value={selection}
                onValueChange={(_event, selected) => setSelection(selected)}
              />
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setSelection(null)}
                  style={({ pressed }) => [styles.action, pressed && styles.pressed]}
                >
                  <Text style={styles.actionText}>Cancel</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => confirm(selection)}
                  style={({ pressed }) => [styles.action, pressed && styles.pressed]}
                >
                  <Text style={styles.actionText}>Done</Text>
                </Pressable>
              </View>
            </View>
          </SafeAreaView>
        </Modal>
      ) : null}
    </View>
  );
}

const fieldStyles = createThemedStyles(colors => StyleSheet.create({
  group: { gap: 6 },
  control: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  value: { flexShrink: 1, color: colors.text, fontSize: 16 },
  pressed: { backgroundColor: colors.pressed },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim, padding: 16 },
  sheet: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: 8 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 8 },
  action: {
    minHeight: 48,
    minWidth: 56,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    borderCurve: 'continuous',
  },
  actionText: { color: colors.primary, fontSize: 16, fontWeight: '700' },
}));
