import { validateDraft, type TimesheetEntry } from '../domain/timesheet.ts';

const STORAGE_KEY = 'shiftam:entries:v1';
const LEGACY_STORAGE_KEY = 'shiftlog:entries:v1';

type EntriesStorage = {
  multiGet(keys: string[]): Promise<readonly (readonly [string, string | null])[]>;
  setItem(key: string, value: string): Promise<void>;
};

export class InvalidEntriesError extends Error {
  constructor() {
    super('Saved entries could not be read. They are still on this device.');
    this.name = 'InvalidEntriesError';
  }
}

function isEntry(value: unknown): value is TimesheetEntry {
  if (typeof value !== 'object' || value === null) return false;

  const entry = value as Record<string, unknown>;
  if (
    typeof entry.id !== 'string' || !entry.id ||
    typeof entry.date !== 'string' ||
    typeof entry.startTime !== 'string' ||
    typeof entry.endTime !== 'string' ||
    typeof entry.breakMinutes !== 'number' ||
    (entry.note !== undefined && typeof entry.note !== 'string') ||
    entry.status !== 'Submitted' ||
    typeof entry.createdAt !== 'string' ||
    !entry.createdAt.endsWith('Z') ||
    !Number.isFinite(Date.parse(entry.createdAt))
  ) {
    return false;
  }

  const result = validateDraft({
    date: entry.date,
    startTime: entry.startTime,
    endTime: entry.endTime,
    breakMinutes: String(entry.breakMinutes),
    note: '',
  });

  return result.workedMinutes !== null && entry.workedMinutes === result.workedMinutes;
}

export async function loadEntries(storage: Pick<EntriesStorage, 'multiGet'>): Promise<TimesheetEntry[]> {
  // Native getItem returns null for both a missing key and a stored empty string.
  const values = new Map(await storage.multiGet([STORAGE_KEY, LEGACY_STORAGE_KEY]));
  const current = values.get(STORAGE_KEY);
  const legacy = values.get(LEGACY_STORAGE_KEY);
  if (current === undefined || legacy === undefined) throw new InvalidEntriesError();
  // The next successful submission writes the complete history to the current key.
  const stored = current ?? legacy;
  if (stored === null) return [];

  let entries: unknown;
  try {
    entries = JSON.parse(stored);
  } catch {
    throw new InvalidEntriesError();
  }

  if (!Array.isArray(entries) || !entries.every(isEntry)) {
    throw new InvalidEntriesError();
  }
  if (new Set(entries.map(entry => entry.id)).size !== entries.length) {
    throw new InvalidEntriesError();
  }

  return entries;
}

export async function saveEntries(
  storage: Pick<EntriesStorage, 'setItem'>,
  entries: TimesheetEntry[],
): Promise<void> {
  await storage.setItem(STORAGE_KEY, JSON.stringify(entries));
}
