import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Shell } from '../dist/Shell.js';

const render = (props, child) =>
  renderToStaticMarkup(
    createElement(
      Shell,
      { nav: createElement(Shell.Item, props, child) },
      null,
    ),
  );

test('an expandable row without a destination is the toggle button, and meta precedes the chevron', () => {
  const out = render(
    { as: 'div', label: 'Agents', meta: createElement('i', { id: 'dot' }) },
    createElement(Shell.Item, { as: 'div', label: 'Workstation' }),
  );
  const row = out.match(/<div[^>]*aria-expanded="false"[^>]*>/)?.[0] ?? '';
  assert.match(row, /role="button"/);
  assert.match(row, /tabindex="0"/);
  assert.doesNotMatch(out, /<button[^>]*aria-label="Expand Agents"/);
  const dot = out.indexOf('id="dot"');
  assert.ok(dot > 0);
  assert.match(out.slice(dot), /^[^]*?<svg[^>]*text-text-mute/);
  assert.match(out, /grid-template-rows:0fr/);
  assert.match(out, /inert=""/);
});

test('a sub-item renders meta, a detail line and a house tooltip', () => {
  const out = render(
    { as: 'div', label: 'Agents', active: true },
    createElement(Shell.Item, {
      as: 'div',
      label: 'Workstation',
      detail: 'HTTPS · seen 2s ago',
      tooltip: 'online',
      meta: createElement('i', { id: 'sub-dot' }),
    }),
  );
  assert.match(out, /aria-expanded="true"/);
  assert.match(out, /grid-template-rows:1fr/);
  assert.match(out, /HTTPS · seen 2s ago/);
  assert.match(out, /data-tip="online"/);
  assert.match(out, /id="sub-dot"/);
  assert.match(out, /flex-col text-left/);
});
