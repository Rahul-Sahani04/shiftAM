import { StyleSheet, View } from 'react-native';

export function TimeIcon({ kind, color }: { kind: 'clock' | 'calendar'; color: string }) {
  return (
    <View aria-hidden style={styles.frame}>
      {kind === 'clock' ? (
        <View style={[styles.clock, { borderColor: color }]}>
          <View style={[styles.hands, { borderColor: color }]} />
        </View>
      ) : (
        <>
          <View style={[styles.calendar, { borderColor: color }]}>
            <View style={[styles.calendarRule, { backgroundColor: color }]} />
          </View>
          <View style={[styles.binding, styles.bindingStart, { backgroundColor: color }]} />
          <View style={[styles.binding, styles.bindingEnd, { backgroundColor: color }]} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  clock: { width: 20, height: 20, borderRadius: 10, borderWidth: 2 },
  hands: {
    position: 'absolute',
    top: 3,
    left: 7,
    width: 5,
    height: 6,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderBottomLeftRadius: 2,
  },
  calendar: { width: 18, height: 17, marginTop: 2, borderRadius: 4, borderWidth: 2 },
  calendarRule: { height: 2, marginTop: 3 },
  binding: { position: 'absolute', top: 2, width: 2, height: 5, borderRadius: 1 },
  bindingStart: { start: 8 },
  bindingEnd: { end: 8 },
});
