import { createContext, useContext, type PropsWithChildren } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';

const light = {
  background: '#FBFCFE',
  surface: '#FFFFFF',
  inset: '#F1F3F7',
  text: '#131925',
  muted: '#535D6D',
  border: '#E1E5EC',
  fieldBorder: '#788292',
  primary: '#192231',
  onPrimary: '#FFFFFF',
  primaryPressed: '#344155',
  tint: '#E7EBF1',
  error: '#A1273D',
  pressed: '#E4E8F0',
  disabled: '#E1E5EC',
  scrim: '#13192580',
};

const dark: typeof light = {
  background: '#121212',
  surface: '#1E1E1E',
  inset: '#2E2E2E',
  text: '#F5F5F5',
  muted: '#B8B8B8',
  border: '#3D3D3D',
  fieldBorder: '#919191',
  primary: '#A3C7B9',
  onPrimary: '#102720',
  primaryPressed: '#89AF9F',
  tint: '#303B36',
  error: '#FFACA8',
  pressed: '#3A3A3A',
  disabled: '#3D3D3D',
  scrim: '#000000B3',
};

export function createThemedStyles<T>(createStyles: (colors: typeof light) => T) {
  return { light: createStyles(light), dark: createStyles(dark) };
}

const sharedStyles = createThemedStyles(colors => StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 24,
    borderCurve: 'continuous',
    padding: 16,
  },
  heading: { color: colors.text, fontSize: 23, fontWeight: '800', letterSpacing: -0.5 },
  label: { color: colors.text, fontSize: 14, fontWeight: '600' },
  muted: { color: colors.muted, fontSize: 14 },
  field: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    borderRadius: 16,
    borderCurve: 'continuous',
    backgroundColor: colors.inset,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  invalidField: { borderColor: colors.error },
  error: { color: colors.error, fontSize: 14 },
}));

const themes = {
  light: { scheme: 'light', colors: light, common: sharedStyles.light },
  dark: { scheme: 'dark', colors: dark, common: sharedStyles.dark },
} as const;

const ThemeContext = createContext<(typeof themes)[keyof typeof themes]>(themes.light);

export function ThemeProvider({ children }: PropsWithChildren) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return <ThemeContext.Provider value={themes[scheme]}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
