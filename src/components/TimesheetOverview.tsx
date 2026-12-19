import { useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';

import { currentWeek, formatMinutes, parseLocalDate, summarizeWeek, type TimesheetEntry } from '../domain/timesheet';
import { colors, common, displayDate } from '../theme';

export function WeekSummary({ entries }: { entries: TimesheetEntry[] | null }) {
  const [week, setWeek] = useState(() => currentWeek(new Date()));

  useEffect(() => {
    function refreshWeek() {
      const next = currentWeek(new Date());
      setWeek(previous => previous.start === next.start ? previous : next);
    }

    const timer = setInterval(refreshWeek, 60_000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refreshWeek();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  const start = parseLocalDate(week.start);
  const end = parseLocalDate(week.end);
  const summary = entries ? summarizeWeek(entries, week) : null;

  return (
    <View style={[common.card, styles.summary]}>
      <View style={styles.row}>
        <Text accessibilityRole="header" style={styles.weekTitle}>This week</Text>
        {start && end ? (
          <Text style={common.muted}>{displayDate(start)} – {displayDate(end)}</Text>
        ) : null}
      </View>
      <View style={styles.summaryTotal}>
        <Text style={styles.weekTotal}>{summary ? formatMinutes(summary.workedMinutes) : '—'}</Text>
        {summary ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{summary.count === 1 ? '1 entry' : `${summary.count} entries`}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function EntryRow({ item }: { item: TimesheetEntry }) {
  const date = parseLocalDate(item.date);

  return (
    <View style={[common.card, styles.entry]}>
      <View style={styles.row}>
        <Text style={styles.entryDate}>{date ? displayDate(date, true) : item.date}</Text>
        <Text style={styles.entryTotal}>{formatMinutes(item.workedMinutes)}</Text>
      </View>
      <View style={styles.row}>
        <Text style={common.muted}>{item.startTime} – {item.endTime}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{item.status}</Text>
        </View>
      </View>
      {item.note ? <Text style={styles.note}>{item.note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { padding: 18, gap: 12 },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  summaryTotal: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  weekTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  weekTotal: { color: colors.primary, fontSize: 34, fontWeight: '700', fontVariant: ['tabular-nums'] },
  badge: {
    backgroundColor: colors.tint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderCurve: 'continuous',
    alignSelf: 'flex-start',
  },
  badgeText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  entry: { gap: 7 },
  entryDate: { color: colors.text, fontSize: 16, fontWeight: '600', flexShrink: 1 },
  entryTotal: { color: colors.primary, fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] },
  note: { color: colors.text, fontSize: 14, paddingTop: 4 },
});
