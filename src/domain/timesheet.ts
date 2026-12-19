export type TimesheetDraft = {
  date: string;
  startTime: string;
  endTime: string;
  breakMinutes: string;
  note: string;
};

export type TimesheetEntry = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  note?: string;
  workedMinutes: number;
  status: 'Submitted';
  createdAt: string;
};

export type FieldErrors = Partial<Record<Exclude<keyof TimesheetDraft, 'note'>, string>>;

type Validation =
  | { errors: FieldErrors; workedMinutes: null }
  | { errors: FieldErrors; workedMinutes: number; breakMinutes: number };

type Week = { start: string; end: string };

export function formatLocalDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseCalendarDate(value: string): Date | null {
  if (value.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const [year, month, day] = value.split('-').map(Number);
  if (year === 0) return null;

  // A saved calendar day must remain valid even in a timezone that skipped it.
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? date
    : null;
}

export function parseLocalDate(value: string): Date | null {
  const calendar = parseCalendarDate(value);
  if (!calendar) return null;

  // Use local noon when supplying a date to the native picker.
  const date = new Date(2000, 0, 1, 12);
  date.setFullYear(calendar.getUTCFullYear(), calendar.getUTCMonth(), calendar.getUTCDate());
  return formatLocalDate(date) === value ? date : null;
}

const shortDate = new Intl.DateTimeFormat(undefined, { timeZone: 'UTC', month: 'short', day: 'numeric' });
const fullDate = new Intl.DateTimeFormat(undefined, {
  timeZone: 'UTC',
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export function displayDate(value: string, full = false): string {
  const date = parseCalendarDate(value);
  return date ? (full ? fullDate : shortDate).format(date) : value;
}

export function timeInMinutes(value: string): number | null {
  if (value.length !== 5 || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

export function validateDraft(draft: TimesheetDraft): Validation {
  const errors: FieldErrors = {};
  if (!draft.date) {
    errors.date = 'Choose a work date.';
  } else if (!parseCalendarDate(draft.date)) {
    errors.date = 'Choose a valid work date.';
  }

  const start = timeInMinutes(draft.startTime);
  const end = timeInMinutes(draft.endTime);
  if (start === null) {
    errors.startTime = draft.startTime ? 'Choose a valid start time.' : 'Choose a start time.';
  }
  if (end === null) {
    errors.endTime = draft.endTime ? 'Choose a valid end time.' : 'Choose an end time.';
  }

  const elapsed = start === null || end === null ? null : end - start;
  if (elapsed !== null && elapsed <= 0) {
    errors.endTime = 'End time must be after start time on the same day.';
  }

  const breakText = draft.breakMinutes.trim();
  const breakMinutes = Number(breakText);
  if (!breakText) {
    errors.breakMinutes = 'Enter break minutes. Use 0 if you had no break.';
  } else if (!/^\d+$/.test(breakText) || !Number.isSafeInteger(breakMinutes)) {
    errors.breakMinutes = 'Enter a whole number of minutes, 0 or more.';
  } else if (elapsed !== null && elapsed > 0 && breakMinutes >= elapsed) {
    errors.breakMinutes = 'Break must be shorter than the shift.';
  }

  if (elapsed === null || Object.keys(errors).length > 0) {
    return { errors, workedMinutes: null };
  }

  return { errors, breakMinutes, workedMinutes: elapsed - breakMinutes };
}

export function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (minutes === 0) return `${hours}h`;
  if (hours === 0) return `${minutes}m`;
  return `${hours}h ${minutes}m`;
}

export function currentWeek(today: Date): Week {
  const monday = new Date(today);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));

  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);
  return { start: formatLocalDate(monday), end: formatLocalDate(sunday) };
}

export function summarizeWeek(
  entries: readonly Pick<TimesheetEntry, 'date' | 'workedMinutes'>[],
  week: Week,
) {
  let count = 0;
  let workedMinutes = 0;
  for (const entry of entries) {
    if (entry.date >= week.start && entry.date <= week.end) {
      count += 1;
      workedMinutes += entry.workedMinutes;
    }
  }
  return { count, workedMinutes };
}
