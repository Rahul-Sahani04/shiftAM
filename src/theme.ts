import { StyleSheet } from 'react-native';

export const colors = {
  background: '#F6F7F4',
  surface: '#FFFFFF',
  primary: '#176B50',
  text: '#172B24',
  muted: '#687770',
  border: '#E4E8E4',
  fieldBorder: '#AEBBB3',
  tint: '#ECF4EE',
  error: '#A62938',
  pressed: '#DEEDE2',
  disabled: '#DCE5DE',
};

export const common = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    borderCurve: 'continuous',
    padding: 16,
  },
  heading: { color: colors.text, fontSize: 21, fontWeight: '700' },
  label: { color: colors.text, fontSize: 14, fontWeight: '600' },
  muted: { color: colors.muted, fontSize: 14 },
  field: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    borderRadius: 12,
    borderCurve: 'continuous',
    backgroundColor: colors.background,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  invalidField: { borderColor: colors.error },
  error: { color: colors.error, fontSize: 14 },
});

const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const fullDate = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export function displayDate(date: Date, full = false): string {
  return (full ? fullDate : shortDate).format(date);
}
