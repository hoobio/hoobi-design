import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Card } from '../dist/Card.js';

const html = (props) => renderToStaticMarkup(createElement(Card, props, 'body'));

test('actions share one centred row aligned to the title first line', () => {
  const out = html({ title: 'T', actions: createElement('span', null, 'a') });
  assert.match(out, /flex items-start justify-between/);
  assert.match(out, /min-h-7 shrink-0 items-center/);
  assert.match(out, /pt-1/);
  assert.doesNotMatch(out, /items-baseline/);
});

test('wrapActions gives the title a floor and lets the actions wrap under it', () => {
  const out = html({ title: 'T', actions: createElement('span', null, 'a'), wrapActions: true });
  assert.match(out, /flex-wrap gap-x-3 gap-y-2/);
  assert.match(out, /flex-\[1_1_16rem\]/);
  assert.match(out, /max-w-full flex-wrap items-center/);
  assert.doesNotMatch(out, /shrink-0/);
});

test('a title without actions has no first-line offset and no actions row', () => {
  const out = html({ title: 'T' });
  assert.doesNotMatch(out, /pt-1|min-h-7/);
});
