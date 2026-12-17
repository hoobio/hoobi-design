import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MultiSelect, toggleGroupValues } from '../dist/MultiSelect.js';

const options = [
  {
    value: 'work',
    label: 'Work',
    children: [
      { value: 'au', label: 'AU/NZ' },
      { value: 'eu', label: 'MY/EU' },
    ],
  },
  { value: 'personal', label: 'Personal' },
];

const html = (value) =>
  renderToStaticMarkup(
    createElement(MultiSelect, { label: 'Account', options, value, onChange() {}, open: true }),
  );

test('a group renders its children in a labelled group after a parent checkbox', () => {
  const out = html([]);
  assert.match(out, /role="group"[^>]*aria-label="Work"/);
  assert.equal(out.match(/type="checkbox"/g).length, 4);
});

test('the parent is checked when every child is selected, and the count covers leaves only', () => {
  const out = html(['au', 'eu']);
  assert.equal(out.match(/checked=""/g).length, 3);
  assert.match(out, />2</);
});

test('the parent is unchecked while only some children are selected', () => {
  assert.equal(html(['au']).match(/checked=""/g).length, 1);
});

test('toggleGroupValues selects the rest, then clears all members', () => {
  assert.deepEqual(toggleGroupValues(['au', 'eu'], ['au', 'personal']), ['au', 'personal', 'eu']);
  assert.deepEqual(toggleGroupValues(['au', 'eu'], ['au', 'eu', 'personal']), ['personal']);
});
