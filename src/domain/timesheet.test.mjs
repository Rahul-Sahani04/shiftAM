import assert from 'node:assert/strict';
import test from 'node:test';
import {
  currentWeek,
  displayDate,
  formatLocalDate,
  formatMinutes,
  parseLocalDate,
  summarizeWeek,
  validateDraft,
} from './timesheet.ts';

const shift = {
  date: '2026-12-19',
  startTime: '09:00',
  endTime: '17:30',
  breakMinutes: '30',
  note: '',
};

for (const [endTime, breakMinutes, expected] of [
  ['17:30', '30', 480],
  ['17:00', '30', 450],
  ['10:15', '0', 75],
  ['09:01', '0', 1],
]) {
  test(`09:00–${endTime} with ${breakMinutes} break minutes pays ${expected} minutes`, () => {
    assert.deepEqual(validateDraft({ ...shift, endTime, breakMinutes }), {
      workedMinutes: expected,
      breakMinutes: Number(breakMinutes),
      errors: {},
    });
  });
}

for (const [field, value, message] of [
  ['startTime', '', /choose a start time/i],
  ['endTime', '', /choose an end time/i],
  ['startTime', '24:00', /valid start time/i],
  ['endTime', '09:60', /valid end time/i],
  ['startTime', '9:00', /valid start time/i],
  ['endTime', '08:59', /after start time/i],
  ['endTime', '09:00', /after start time/i],
  ['date', '2026-02-29', /valid work date/i],
  ['date', '2026-12-19\n', /valid work date/i],
  ['date', '', /choose a work date/i],
  ['breakMinutes', '', /enter break minutes/i],
  ['breakMinutes', '   ', /enter break minutes/i],
  ['breakMinutes', '-1', /whole number/i],
  ['breakMinutes', '1.5', /whole number/i],
  ['breakMinutes', '12abc', /whole number/i],
  ['breakMinutes', '1e2', /whole number/i],
  ['breakMinutes', '9007199254740993', /whole number/i],
  ['breakMinutes', '510', /shorter than the shift/i],
  ['breakMinutes', '511', /shorter than the shift/i],
]) {
  test(`rejects ${field} = ${JSON.stringify(value)} with a field error`, () => {
    const result = validateDraft({ ...shift, [field]: value });
    assert.match(result.errors[field], message);
    assert.equal(result.workedMinutes, null);
  });
}

test('reports all missing fields in one validation pass', () => {
  const { errors } = validateDraft({ date: '', startTime: '', endTime: '', breakMinutes: '', note: '' });
  assert.deepEqual(Object.keys(errors).sort(), ['breakMinutes', 'date', 'endTime', 'startTime']);
});

test('trims break input before converting it', () => {
  assert.equal(validateDraft({ ...shift, breakMinutes: '  30  ' }).breakMinutes, 30);
});

test('round-trips a valid leap day in the local calendar', () => {
  const date = parseLocalDate('2024-02-29');
  assert.ok(date);
  assert.equal(date.getDate(), 29);
  assert.equal(formatLocalDate(date), '2024-02-29');
});

test('keeps a date-only label on the same day after changing timezones', () => {
  const oldTimezone = process.env.TZ;
  try {
    process.env.TZ = 'Pacific/Honolulu';
    const before = displayDate('2026-12-19', true);
    process.env.TZ = 'Pacific/Kiritimati';
    assert.equal(displayDate('2026-12-19', true), before);
    assert.notEqual(displayDate('2026-12-18', true), before);
  } finally {
    if (oldTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = oldTimezone;
  }
});

test('formats whole hours, partial hours and minutes', () => {
  assert.deepEqual([0, 45, 480, 930].map(formatMinutes), ['0h', '45m', '8h', '15h 30m']);
});

test('starts a new week between local Sunday night and Monday morning', () => {
  assert.deepEqual(currentWeek(new Date(2026, 11, 20, 23, 59)), {
    start: '2026-12-14',
    end: '2026-12-20',
  });
  assert.deepEqual(currentWeek(new Date(2026, 11, 21, 0, 1)), {
    start: '2026-12-21',
    end: '2026-12-27',
  });
});

test('keeps local week boundaries across a DST change and a year boundary', () => {
  assert.deepEqual(currentWeek(new Date(2026, 2, 8, 23, 59)), {
    start: '2026-03-02',
    end: '2026-03-08',
  });
  assert.deepEqual(currentWeek(new Date(2027, 0, 1)), {
    start: '2026-12-28',
    end: '2027-01-03',
  });
});

test('sums shifts at both week boundaries and ignores submission dates', () => {
  const entries = [
    { date: '2026-12-14', workedMinutes: 480, createdAt: '2026-12-21T10:00:00.000Z' },
    { date: '2026-12-20', workedMinutes: 450, createdAt: '2026-12-21T10:00:00.000Z' },
    { date: '2026-12-13', workedMinutes: 900, createdAt: '2026-12-19T10:00:00.000Z' },
    { date: '2026-12-21', workedMinutes: 900, createdAt: '2026-12-19T10:00:00.000Z' },
  ];
  assert.deepEqual(summarizeWeek(entries, currentWeek(new Date(2026, 11, 19))), {
    count: 2,
    workedMinutes: 930,
  });
});

test('includes both intentional shifts on the same day', () => {
  const entries = [
    { date: '2026-12-19', workedMinutes: 480 },
    { date: '2026-12-19', workedMinutes: 450 },
  ];
  assert.deepEqual(summarizeWeek(entries, currentWeek(new Date(2026, 11, 19))), {
    count: 2,
    workedMinutes: 930,
  });
});

test('returns a zero total for an empty week', () => {
  assert.deepEqual(summarizeWeek([], currentWeek(new Date(2026, 11, 19))), {
    count: 0,
    workedMinutes: 0,
  });
});
