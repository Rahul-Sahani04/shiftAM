import { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type GestureResponderEvent, type NativeTouchEvent } from 'react-native';

import { dialMovement, dialPosition, dialSelection, dialTime, minutesPerDay, type ShiftEndpoint } from '../domain/shiftDial';
import { formatMinutes, timeInMinutes, validateDraft, type TimesheetDraft } from '../domain/timesheet';
import { createThemedStyles, useTheme } from '../theme';

const dialSize = 224;
const center = dialSize / 2;
const radius = 88;
const arcWidth = 14;
const arcRadius = radius + arcWidth / 2;
const arcSize = arcRadius * 2;
const thumbSize = 32;
const hitRadius = 24;
const tickMinutes = 30;
const suggestedTimes = { startTime: 9 * 60, endTime: 17 * 60 };
const endpoints = ['startTime', 'endTime'] as const;

function pointOnDial(minute: number) {
  const angle = minute / minutesPerDay * 2 * Math.PI;
  return { x: center + radius * Math.sin(angle), y: center - radius * Math.cos(angle), angle };
}

const ticks = Array.from({ length: minutesPerDay / tickMinutes }, (_, index) => {
  const minute = index * tickMinutes;
  const { x, y, angle } = pointOnDial(minute);
  return { left: x - 1, top: y - 3, transform: [{ rotate: `${angle}rad` }] };
});

const DialTrack = memo(function DialTrack() {
  const { scheme } = useTheme();
  const styles = dialStyles[scheme];
  return (
    <>
      <View style={styles.track} />
      {ticks.map((position, index) => (
        <View key={index} style={[styles.tick, position]} />
      ))}
    </>
  );
});

type Drag = {
  endpoint: ShiftEndpoint;
  identifier: NativeTouchEvent['identifier'];
  originX: number;
  originY: number;
  startX: number;
  startY: number;
  lastAngleMinute: number | null;
  minute: number;
  position: number | null;
};

type Props = {
  draft: TimesheetDraft;
  workedMinutes: number | null;
  compact: boolean;
  disabled: boolean;
  onChange: (endpoint: ShiftEndpoint, value: string) => void;
  onDragChange: (dragging: boolean) => void;
};

function angleMinute(x: number, y: number) {
  return Math.atan2(x, -y) * minutesPerDay / (2 * Math.PI);
}

function ShiftArc({ start, end }: { start: number; end: number }) {
  const { scheme } = useTheme();
  const styles = dialStyles[scheme];
  const sweep = (end - start) / minutesPerDay * 360;
  const rotation = start / minutesPerDay * 360;
  return (
    <View style={[styles.arc, { transform: [{ rotate: `${rotation}deg` }] }]}>
      {/* Each window reveals up to half the ring as the opposite semicircle rotates into it. */}
      <View style={[styles.arcWindow, styles.rightHalf]}>
        <View style={[styles.arcRotor, styles.offsetLeft, { transform: [{ rotate: `${Math.min(sweep, 180)}deg` }] }]}>
          <View style={styles.arcWindow}>
            <View style={styles.arcStroke} />
          </View>
        </View>
      </View>
      {sweep > 180 ? (
        <View style={styles.arcWindow}>
          <View style={[styles.arcRotor, { transform: [{ rotate: `${sweep - 180}deg` }] }]}>
            <View style={[styles.arcWindow, styles.rightHalf]}>
              <View style={[styles.arcStroke, styles.offsetLeft]} />
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function ShiftPreview({ draft, workedMinutes, compact, disabled, onChange, onDragChange }: Props) {
  const { common, scheme } = useTheme();
  const styles = dialStyles[scheme];
  const drag = useRef<Drag | null>(null);
  const [active, setActive] = useState<ShiftEndpoint | null>(null);
  const [position, setPosition] = useState<number | null>(null);
  const start = timeInMinutes(draft.startTime);
  const end = timeInMinutes(draft.endTime);
  const selection = active !== null && position !== null
    ? dialSelection(active, position, active === 'startTime' ? end : start)
    : null;
  const displayedDraft = active !== null && selection !== null ? { ...draft, [active]: dialTime(selection) } : draft;
  const displayedMinutes = displayedDraft === draft ? workedMinutes : validateDraft(displayedDraft).workedMinutes;
  const duration = displayedMinutes === null ? '—' : formatMinutes(displayedMinutes);
  const visualStart = active === 'startTime' && position !== null ? position : start;
  const visualEnd = active === 'endTime' && position !== null ? position : end;
  const startPoint = pointOnDial(visualStart ?? suggestedTimes.startTime);
  const endPoint = pointOnDial(visualEnd ?? suggestedTimes.endTime);

  useEffect(() => () => {
    if (drag.current) onDragChange(false);
  }, [onDragChange]);

  function handleAt({ locationX, locationY }: NativeTouchEvent): ShiftEndpoint | null {
    const startDistance = Math.hypot(locationX - startPoint.x, locationY - startPoint.y);
    const endDistance = Math.hypot(locationX - endPoint.x, locationY - endPoint.y);
    const startHit = end !== 0 && startDistance <= hitRadius;
    const endHit = start !== minutesPerDay - 1 && endDistance <= hitRadius;
    if (startHit && (!endHit || startDistance <= endDistance)) return 'startTime';
    return endHit ? 'endTime' : null;
  }

  function beginDrag({ nativeEvent }: GestureResponderEvent) {
    const endpoint = handleAt(nativeEvent);
    if (disabled || !endpoint) return;
    const { identifier, locationX, locationY, pageX, pageY } = nativeEvent;
    const current = endpoint === 'startTime' ? start : end;
    drag.current = {
      endpoint,
      identifier,
      originX: pageX - locationX + center,
      originY: pageY - locationY + center,
      startX: pageX,
      startY: pageY,
      lastAngleMinute: angleMinute(locationX - center, locationY - center),
      minute: current ?? suggestedTimes[endpoint],
      position: null,
    };
    setActive(endpoint);
    onDragChange(true);
    return true;
  }

  function moveDrag({ nativeEvent }: GestureResponderEvent) {
    const current = drag.current;
    if (!current || disabled) return;
    const touch = nativeEvent.changedTouches.find(item => item.identifier === current.identifier);
    if (!touch) return;
    const { pageX, pageY } = touch;
    if (current.position === null && Math.hypot(pageX - current.startX, pageY - current.startY) < 4) return;

    const x = pageX - current.originX;
    const y = pageY - current.originY;
    if (Math.hypot(x, y) < radius / 3) {
      current.lastAngleMinute = null;
      return;
    }
    const nextAngle = angleMinute(x, y);
    const movement = current.lastAngleMinute === null ? 0 : dialMovement(current.lastAngleMinute, nextAngle);
    current.lastAngleMinute = nextAngle;
    current.minute = Math.min(minutesPerDay - 1, Math.max(0, current.minute + movement));

    const other = current.endpoint === 'startTime' ? end : start;
    const next = dialPosition(current.endpoint, current.minute, other);
    if (next === current.position) return;
    current.position = next;
    setPosition(next);
  }

  function finishDrag(commit: boolean) {
    const current = drag.current;
    drag.current = null;
    setActive(null);
    setPosition(null);
    if (current) onDragChange(false);
    if (commit && !disabled && current && current.position !== null) {
      const other = current.endpoint === 'startTime' ? end : start;
      const settled = dialSelection(current.endpoint, current.position, other);
      if (settled !== null) onChange(current.endpoint, dialTime(settled));
    }
  }

  if (compact) {
    return (
      <View style={styles.compact}>
        <Text style={common.label}>Worked time</Text>
        <Text accessibilityLiveRegion="polite" style={styles.duration}>{duration}</Text>
      </View>
    );
  }

  return (
    <View style={styles.preview}>
      <View style={styles.dial}>
        <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
          <DialTrack />
          {visualStart !== null && visualEnd !== null && visualStart < visualEnd ? (
            <ShiftArc start={visualStart} end={visualEnd} />
          ) : null}
          {endpoints.map(endpoint => {
            const isStart = endpoint === 'startTime';
            const point = isStart ? startPoint : endPoint;
            return (
              <View
                key={endpoint}
                style={[
                  styles.thumb,
                  isStart && styles.startThumb,
                  active === endpoint && styles.activeThumb,
                  disabled && styles.disabledThumb,
                  { left: point.x - thumbSize / 2, top: point.y - thumbSize / 2 },
                ]}
              >
                <Text style={[styles.thumbText, isStart && styles.startThumbText]}>{isStart ? 'S' : 'E'}</Text>
              </View>
            );
          })}
        </View>
        <View pointerEvents="none" style={styles.readout}>
          <Text aria-hidden style={styles.times}>
            {displayedDraft.startTime || '—'} – {displayedDraft.endTime || '—'}
          </Text>
          <Text
            accessibilityLabel={`Worked time, ${displayedMinutes === null ? 'unavailable' : duration}`}
            accessibilityLiveRegion="polite"
            style={styles.duration}
          >
            {duration}
          </Text>
          <Text aria-hidden style={common.muted}>Worked time</Text>
        </View>
        <View
          aria-hidden
          collapsable={false}
          style={StyleSheet.absoluteFill}
          onStartShouldSetResponder={event => !disabled && handleAt(event.nativeEvent) !== null}
          onResponderGrant={beginDrag}
          onResponderMove={moveDrag}
          onResponderRelease={event => {
            moveDrag(event);
            finishDrag(true);
          }}
          onResponderTerminate={() => finishDrag(false)}
          onResponderTerminationRequest={() => false}
        />
      </View>
      <Text aria-hidden style={[common.muted, styles.hint]}>24-hour dial · Drag S or E to adjust</Text>
    </View>
  );
}

const dialStyles = createThemedStyles(colors => StyleSheet.create({
  preview: { alignItems: 'center', gap: 4, paddingBottom: 4 },
  dial: { width: dialSize, height: dialSize, justifyContent: 'center', alignItems: 'center' },
  track: {
    position: 'absolute',
    top: center - radius - 5,
    left: center - radius - 5,
    width: radius * 2 + 10,
    height: radius * 2 + 10,
    borderRadius: radius + 5,
    borderWidth: 10,
    borderColor: colors.tint,
  },
  tick: { position: 'absolute', width: 2, height: 6, borderRadius: 1, backgroundColor: colors.fieldBorder },
  arc: { position: 'absolute', top: center - arcRadius, left: center - arcRadius, width: arcSize, height: arcSize },
  arcWindow: { position: 'absolute', top: 0, left: 0, width: arcRadius, height: arcSize, overflow: 'hidden' },
  rightHalf: { left: arcRadius },
  offsetLeft: { left: -arcRadius },
  arcRotor: { position: 'absolute', top: 0, left: 0, width: arcSize, height: arcSize },
  arcStroke: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: arcSize,
    height: arcSize,
    borderRadius: arcRadius,
    borderWidth: arcWidth,
    borderColor: colors.primary,
  },
  thumb: {
    position: 'absolute',
    width: thumbSize,
    height: thumbSize,
    borderRadius: thumbSize / 2,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startThumb: { backgroundColor: colors.primary },
  activeThumb: { transform: [{ scale: 1.12 }], zIndex: 1 },
  disabledThumb: { opacity: 0.6 },
  thumbText: { color: colors.primary, fontSize: 13, fontWeight: '800' },
  startThumbText: { color: colors.onPrimary },
  readout: { alignItems: 'center', gap: 2 },
  times: { color: colors.muted, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
  duration: { color: colors.text, fontSize: 30, fontWeight: '700', fontVariant: ['tabular-nums'] },
  hint: { textAlign: 'center' },
  compact: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 16,
    backgroundColor: colors.inset,
  },
}));
