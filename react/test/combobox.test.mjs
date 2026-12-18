import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  COMBOBOX_PAGE,
  Combobox,
  ComboboxRow,
  filterOptions,
  renderedCount,
} from '../dist/Combobox.js';

const options = [
  { value: 'brox', label: 'Brox', description: 'Raider' },
  { value: 'jaina', label: 'Jaina', description: 'Raider', disabled: true },
  { value: 'thrall', label: 'Thrall', description: 'Officer' },
];

const html = (extra) =>
  renderToStaticMarkup(
    createElement(Combobox, { label: 'Member', options, onChange() {}, ...extra }),
  );

test('autoFocus marks the field so a FormDialog can focus it on open', () => {
  assert.match(html({ autoFocus: true }), /<input[^>]*data-autofocus=""/);
  assert.doesNotMatch(html({}), /data-autofocus/);
});

test('the closed field is a collapsed text combobox showing the selected label', () => {
  const out = html({ value: 'thrall' });
  assert.match(out, /<input[^>]*role="combobox"/);
  assert.match(out, /aria-expanded="false"/);
  assert.match(out, /value="Thrall"/);
  assert.doesNotMatch(out, /role="listbox"/);
});

test('clearable draws a clear button only while a single value is set', () => {
  const clear = /<button[^>]*type="button"[^>]*aria-label="Clear"/;
  assert.match(html({ value: 'thrall', clearable: true }), clear);
  assert.match(html({ value: 'unknown-id', clearable: true }), clear);
  assert.doesNotMatch(html({ value: undefined, clearable: true }), clear);
  assert.doesNotMatch(html({ value: '', clearable: true }), clear);
  assert.doesNotMatch(html({ value: 'thrall' }), clear);
  assert.doesNotMatch(html({ value: 'thrall', clearable: true, disabled: true }), clear);
});

test('multiple mode shows the selected labels and a count', () => {
  const out = html({ multiple: true, value: ['brox', 'thrall'] });
  assert.match(out, /value="Brox, Thrall"/);
  assert.match(out, />2<\/span>/);
});

test('the default filter matches the label, ignoring case, and an empty query keeps all', () => {
  assert.deepEqual(
    filterOptions(options, 'A').map((o) => o.value),
    ['jaina', 'thrall'],
  );
  assert.equal(filterOptions(options, '  ').length, 3);
  const byRole = (o, q) => o.description.toLowerCase().includes(q);
  assert.deepEqual(
    filterOptions(options, 'officer', byRole).map((o) => o.value),
    ['thrall'],
  );
});

test('a custom filter runs on an empty query', () => {
  const seen = [];
  const onlyOfficers = (o, q) => {
    seen.push(q);
    return o.description === 'Officer';
  };
  assert.deepEqual(
    filterOptions(options, '', onlyOfficers).map((o) => o.value),
    ['thrall'],
  );
  assert.equal(seen.length, 3);
});

test('a row draws labelNode in place of the label text', () => {
  const row = (option) =>
    renderToStaticMarkup(
      createElement(ComboboxRow, {
        id: 'r',
        option,
        index: 0,
        total: 1,
        active: false,
        selected: false,
        multiple: false,
        onHover() {},
        onPick() {},
      }),
    );
  const out = row({ value: 'a', label: 'Plain', labelNode: createElement('b', null, 'Fancy') });
  assert.match(out, /<b>Fancy<\/b>/);
  assert.doesNotMatch(out, /Plain/);
  assert.match(row({ value: 'a', label: 'Plain' }), />Plain</);
});

test('a long list mounts one page of rows, stretched only to reach the active row', () => {
  assert.equal(renderedCount(1000, COMBOBOX_PAGE, 0), COMBOBOX_PAGE);
  assert.equal(renderedCount(1000, COMBOBOX_PAGE, 120), 121);
  assert.equal(renderedCount(3, COMBOBOX_PAGE, 0), 3);
});

test('a row is an option with its position, selection and disabled state', (t) => {
  const row = (option, extra = {}) =>
    renderToStaticMarkup(
      createElement(ComboboxRow, {
        id: 'r',
        option,
        index: 4,
        total: 1000,
        active: false,
        selected: false,
        multiple: false,
        onHover() {},
        onPick() {},
        ...extra,
      }),
    );
  const out = row(options[1], { selected: true });
  assert.match(out, /role="option"/);
  assert.match(out, /aria-selected="true"/);
  assert.match(out, /aria-disabled="true"/);
  assert.match(out, /aria-setsize="1000"/);
  assert.match(out, /aria-posinset="5"/);
  const many = Array.from({ length: 1000 }, (_, i) => ({ value: String(i), label: `Member ${i}` }));
  const start = performance.now();
  for (const option of filterOptions(many, 'member 9').slice(0, COMBOBOX_PAGE)) row(option);
  t.diagnostic(`filter 1000 and render one page: ${(performance.now() - start).toFixed(1)}ms`);
});
