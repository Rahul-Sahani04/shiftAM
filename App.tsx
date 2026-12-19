import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { TimesheetForm } from './src/components/TimesheetForm';
import { EntryRow, WeekSummary } from './src/components/TimesheetOverview';
import type { TimesheetEntry } from './src/domain/timesheet';
import { InvalidEntriesError, loadEntries, saveEntries } from './src/storage/entries';
import { createThemedStyles, ThemeProvider, useTheme } from './src/theme';

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; entries: TimesheetEntry[] };

function newestFirst(entries: TimesheetEntry[]) {
  return entries.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

function TimesheetScreen() {
  const { colors, common, scheme } = useTheme();
  const styles = screenStyles[scheme];
  const [dialDragging, setDialDragging] = useState(false);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [readAttempt, setReadAttempt] = useState(0);
  const entries = state.status === 'ready' ? state.entries : null;

  useEffect(() => {
    let active = true;
    loadEntries(AsyncStorage)
      .then(loaded => {
        if (active) setState({ status: 'ready', entries: newestFirst(loaded) });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof InvalidEntriesError
          ? error.message
          : 'Could not load saved timesheets. Try again.';
        setState({ status: 'error', message });
      });
    return () => { active = false; };
  }, [readAttempt]);

  function retry() {
    setState({ status: 'loading' });
    setReadAttempt(attempt => attempt + 1);
  }

  async function submit(draft: Omit<TimesheetEntry, 'id' | 'status' | 'createdAt'>) {
    if (!entries) throw new Error('Entries must be loaded before submitting.');

    const createdAt = new Date().toISOString();
    const entry: TimesheetEntry = {
      ...draft,
      id: `${createdAt}-${entries.length}`,
      status: 'Submitted',
      createdAt,
    };
    const next = newestFirst([entry, ...entries]);
    await saveEntries(AsyncStorage, next);
    setState({ status: 'ready', entries: next });
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          scrollEnabled={!dialDragging}
          data={entries ?? undefined}
          renderItem={renderEntry}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          ListHeaderComponent={(
            <View style={styles.header}>
              <View style={styles.hero}>
                <Text style={styles.brand}>shiftAM</Text>
                <Text accessibilityRole="header" style={styles.title}>Timesheet</Text>
              </View>
              <WeekSummary entries={entries} />
              {state.status === 'loading' ? (
                <View style={[common.card, styles.loading]}>
                  <ActivityIndicator color={colors.primary} />
                  <Text style={common.muted} accessibilityLiveRegion="polite">Loading saved timesheets…</Text>
                </View>
              ) : null}
              {state.status === 'error' ? (
                <View style={[common.card, styles.alert]}>
                  <Text style={common.error} accessibilityRole="alert">{state.message}</Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={retry}
                    style={({ pressed }) => [styles.retry, pressed && styles.retryPressed]}
                  >
                    <Text style={styles.retryText}>Retry loading</Text>
                  </Pressable>
                </View>
              ) : null}
              <TimesheetForm
                canSubmit={entries !== null}
                onSave={submit}
                onDialDragChange={setDialDragging}
              />
              <Text accessibilityRole="header" style={common.heading}>Submitted entries</Text>
            </View>
          )}
          ListEmptyComponent={entries ? (
            <View style={common.card}>
              <Text style={common.muted}>Your submitted timesheets will appear here.</Text>
            </View>
          ) : undefined}
          ItemSeparatorComponent={EntrySeparator}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function EntrySeparator() {
  return <View style={separatorStyle} />;
}

function renderEntry({ item }: { item: TimesheetEntry }) {
  return <EntryRow item={item} />;
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <ThemeProvider>
        <TimesheetScreen />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const separatorStyle = { height: 12 };

const screenStyles = createThemedStyles(colors => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: 20, paddingBottom: 32 },
  hero: { gap: 4, paddingVertical: 4 },
  brand: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  title: { color: colors.text, fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  header: { gap: 24, paddingBottom: 12 },
  alert: { gap: 4 },
  loading: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  retry: {
    minHeight: 48,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  retryPressed: { backgroundColor: colors.pressed },
  retryText: { color: colors.primary, fontSize: 16, fontWeight: '700' },
}));
