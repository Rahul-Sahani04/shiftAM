import assert from 'node:assert/strict';
import test from 'node:test';

import { dialMovement, dialPosition, dialSelection, dialTime } from './shiftDial.ts';

test('dragging past the angle seam continues in the same direction', () => {
  assert.equal(dialMovement(719, -719), 2);
  assert.equal(dialMovement(-719, 719), -2);
});

test('dial selection snaps to five-minute steps within the same day', () => {
  assert.equal(dialTime(dialSelection('startTime', 543, null)), '09:05');
  assert.equal(dialTime(dialSelection('startTime', -12, null)), '00:00');
  assert.equal(dialTime(dialSelection('endTime', 1450, null)), '23:59');
});

test('drag positions keep fractional minutes until selection', () => {
  const position = dialPosition('startTime', 543.25, 1020);
  assert.equal(position, 543.25);
  assert.equal(dialSelection('startTime', position, 1020), 545);
  assert.equal(dialPosition('startTime', 1020.75, 1020), 1019);
});

test('both handles preserve the other time, including exact times set with a picker', () => {
  assert.equal(dialTime(dialSelection('startTime', 550, 542)), '09:01');
  assert.equal(dialTime(dialSelection('endTime', 530, 542)), '09:03');
  assert.equal(dialSelection('startTime', 30, 0), null);
  assert.equal(dialSelection('endTime', 1500, 1439), null);
});
