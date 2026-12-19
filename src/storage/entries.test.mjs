import assert from 'node:assert/strict';
import test from 'node:test';
import { loadEntries, saveEntries } from './entries.ts';

const storageKey = 'shiftam:entries:v1';
const legacyStorageKey = 'shiftlog:entries:v1';
const entry = {
  id: 'shift-1',
  date: '2026-12-19',
  startTime: '09:00',
  endTime: '17:30',
  breakMinutes: 30,
  note: 'Stocktake',
  workedMinutes: 480,
  status: 'Submitted',
  createdAt: '2026-12-19T12:00:00.000Z',
};

function memoryStorage() {
  const values = new Map();
  return {
    async getItem(key) {
      return values.get(key) || null;
    },
    async multiGet(keys) {
      return keys.map(key => [key, values.get(key) ?? null]);
    },
    async setItem(key, value) {
      values.set(key, value);
    },
  };
}

test('a missing key loads as empty history', async () => {
  assert.deepEqual(await loadEntries(memoryStorage()), []);
});

test('loads earlier entries and writes them under the current key on the next submission', async () => {
  const storage = memoryStorage();
  const legacy = JSON.stringify([entry]);
  await storage.setItem(legacyStorageKey, legacy);
  const next = [{ ...entry, id: 'shift-2' }, ...await loadEntries(storage)];
  await saveEntries(storage, next);
  assert.deepEqual(await loadEntries(storage), next);
  assert.deepEqual(await storage.multiGet([legacyStorageKey]), [[legacyStorageKey, legacy]]);
});

test('a current history takes precedence over earlier entries', async () => {
  const storage = memoryStorage();
  await storage.setItem(legacyStorageKey, JSON.stringify([entry]));
  await saveEntries(storage, []);
  assert.deepEqual(await loadEntries(storage), []);
});

test('an unreadable earlier history retains its data and reports an error', async () => {
  const storage = memoryStorage();
  await storage.setItem(legacyStorageKey, '[');
  await assert.rejects(loadEntries(storage), { name: 'InvalidEntriesError' });
  assert.deepEqual(await storage.multiGet([storageKey, legacyStorageKey]), [[storageKey, null], [legacyStorageKey, '[']]);
});

test('saves the complete array under the versioned key and loads it again', async () => {
  const storage = memoryStorage();
  await storage.setItem(storageKey, JSON.stringify([entry]));
  const next = [{ ...entry, id: 'shift-2', note: undefined }, ...await loadEntries(storage)];
  await saveEntries(storage, next);
  assert.deepEqual(await storage.multiGet([storageKey]), [[storageKey, JSON.stringify(next)]]);
  const [newEntry, previousEntry] = await loadEntries(storage);
  assert.equal(newEntry.id, 'shift-2');
  assert.equal(newEntry.note, undefined);
  assert.deepEqual(previousEntry, entry);
});

for (const [name, data] of [
  ['an empty stored string', ''],
  ['malformed JSON', '['],
  ['a non-array payload', '{}'],
  ['an incomplete entry', '[{"id":"shift-1"}]'],
  ['an inconsistent worked duration', JSON.stringify([{ ...entry, workedMinutes: 400 }])],
  ['duplicate IDs', JSON.stringify([entry, entry])],
]) {
  test(`rejects ${name} without replacing stored data`, async () => {
    const storage = memoryStorage();
    await storage.setItem(storageKey, data);
    await assert.rejects(loadEntries(storage), { name: 'InvalidEntriesError' });
    assert.deepEqual(await storage.multiGet([storageKey]), [[storageKey, data]]);
  });
}

test('preserves a saved Gregorian date when the new device timezone skipped that date', async () => {
  const oldTimezone = process.env.TZ;
  try {
    process.env.TZ = 'Pacific/Apia';
    const storage = memoryStorage();
    const saved = { ...entry, date: '2011-12-30' };
    await storage.setItem(storageKey, JSON.stringify([saved]));
    assert.deepEqual(await loadEntries(storage), [saved]);
  } finally {
    if (oldTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = oldTimezone;
  }
});

test('propagates a read failure so the screen can offer retry', async () => {
  const failure = new Error('read failed');
  const reject = async () => { throw failure; };
  const storage = { getItem: reject, multiGet: reject };
  await assert.rejects(loadEntries(storage), failure);
});

test('propagates a write failure so the screen can preserve the draft', async () => {
  const failure = new Error('write failed');
  const storage = { async setItem() { throw failure; } };
  await assert.rejects(saveEntries(storage, [entry]), failure);
});
