import assert from 'node:assert/strict';
import { test } from 'node:test';

const { lockAxis, swipeProgress, settlesOpen } = await import('../dist/swipe.js');

test('the axis stays undecided under 10px and locks to the larger delta', () => {
  assert.equal(lockAxis(6, 6), null);
  assert.equal(lockAxis(12, 4), 'x');
  assert.equal(lockAxis(-4, 12), 'y');
});

test('progress follows the finger and clamps to the pane', () => {
  assert.equal(swipeProgress(true, 108, 216), 0.5);
  assert.equal(swipeProgress(true, 400, 216), 1);
  assert.equal(swipeProgress(true, -20, 216), 0);
  assert.equal(swipeProgress(false, -108, 216), 0.5);
});

test('opening settles open past 40% and snaps back before it', () => {
  assert.equal(settlesOpen(true, 0.41, 0), true);
  assert.equal(settlesOpen(true, 0.39, 0), false);
});

test('closing settles closed once 40% of the width is dragged', () => {
  assert.equal(settlesOpen(false, 0.59, 0), false);
  assert.equal(settlesOpen(false, 0.61, 0), true);
});

test('a fast flick decides by direction whatever the distance', () => {
  assert.equal(settlesOpen(true, 0.05, 0.8), true);
  assert.equal(settlesOpen(false, 0.95, -0.8), false);
});
