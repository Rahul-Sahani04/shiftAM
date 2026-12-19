export type ShiftEndpoint = 'startTime' | 'endTime';

export const minutesPerDay = 24 * 60;

export function dialMovement(previous: number, current: number): number {
  const halfDay = minutesPerDay / 2;
  return ((current - previous + minutesPerDay + halfDay) % minutesPerDay) - halfDay;
}

export function dialPosition(endpoint: ShiftEndpoint, minute: number, other: number | null): number | null {
  const min = endpoint === 'endTime' && other !== null ? other + 1 : 0;
  const max = endpoint === 'startTime' && other !== null ? other - 1 : minutesPerDay - 1;
  if (min > max) return null;

  return Math.min(max, Math.max(min, minute));
}

export function dialSelection(endpoint: ShiftEndpoint, minute: number, other: number | null): number | null {
  const step = 5;
  return dialPosition(endpoint, Math.round(minute / step) * step, other);
}

export function dialTime(minute: number): string {
  const hours = String(Math.floor(minute / 60)).padStart(2, '0');
  const minutes = String(minute % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
}
