import { useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { currentWeek, displayDate, formatMinutes, summarizeWeek, type TimesheetEntry } from '../domain/timesheet';
import { createThemedStyles, useTheme } from '../theme';
import { TimeIcon } from './TimeIcon';

export function WeekSummary({ entries }: { entries: TimesheetEntry[] | null }) {
  const { colors, common, scheme } = useTheme();
  const styles = overviewStyles[scheme];
  const [week, setWeek] = useState(() => currentWeek(new Date()));
  const { width, fontScale } = useWindowDimensions();
  const stackMetrics = width < 360 || fontScale > 1.25;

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

  const summary = entries ? summarizeWeek(entries, week) : null;

  return (
    <View style={styles.summary}>
      <View style={styles.row}>
        <Text accessibilityRole="header" style={common.heading}>This week</Text>
        <Text style={common.muted}>{displayDate(week.start)} – {displayDate(week.end)}</Text>
      </View>
      <View style={[styles.metrics, stackMetrics && styles.stacked]}>
        <View style={[styles.metric, !stackMetrics && styles.metricColumn]}>
          <View style={styles.metricHeading}>
            <Text style={styles.metricLabel}>Worked time</Text>
            <TimeIcon kind="clock" color={colors.muted} />
          </View>
          <Text style={styles.metricValue}>{summary ? formatMinutes(summary.workedMinutes) : '—'}</Text>
        </View>
        <View style={[styles.metric, !stackMetrics && styles.metricColumn]}>
          <View style={styles.metricHeading}>
            <Text style={styles.metricLabel}>Submitted shifts</Text>
            <TimeIcon kind="calendar" color={colors.muted} />
          </View>
          <Text style={styles.metricValue}>{summary?.count ?? '—'}</Text>
        </View>
      </View>
    </View>
  );
}

export function EntryRow({ item }: { item: TimesheetEntry }) {
  const { common, scheme } = useTheme();
  const styles = overviewStyles[scheme];
  return (
    <View style={[common.card, styles.entry]}>
      <View style={styles.row}>
        <Text style={styles.entryDate}>{displayDate(item.date, true)}</Text>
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

const overviewStyles = createThemedStyles(colors => StyleSheet.create({
  summary: { gap: 12 },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  metrics: { flexDirection: 'row', gap: 12 },
  stacked: { flexDirection: 'column' },
  metricColumn: { flex: 1, minWidth: 0 },
  metric: {
    gap: 8,
    backgroundColor: colors.inset,
    borderRadius: 20,
    borderCurve: 'continuous',
    padding: 16,
  },
  metricHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  metricValue: { color: colors.text, fontSize: 30, fontWeight: '700', fontVariant: ['tabular-nums'] },
  metricLabel: { color: colors.text, flexShrink: 1, fontSize: 13, fontWeight: '700' },
  badge: {
    backgroundColor: colors.tint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderCurve: 'continuous',
    alignSelf: 'flex-start',
  },
  badgeText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  entry: { gap: 8 },
  entryDate: { color: colors.text, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  entryTotal: { color: colors.primary, fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] },
  note: { color: colors.text, fontSize: 14, paddingTop: 4 },
}));
