import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '../dist/Button.js';
import { Modal } from '../dist/Modal.js';

const render = (props) =>
  renderToStaticMarkup(
    createElement(Modal, { open: false, onClose() {}, title: 'T', ...props }, 'body'),
  );

test('Modal md keeps the 85dvh cap and the padded scrolling body', () => {
  const html = render({});
  assert.match(html, /max-h-\[min\(85dvh/);
  assert.match(html, /overflow-y-auto/);
  assert.match(html, /--pad:16px/);
});

test('Modal size full fills the viewport and drops the cap and radius below sm', () => {
  const html = render({ size: 'full' });
  assert.doesNotMatch(html, /85dvh/);
  assert.match(html, /h-\[calc\(100dvh-2rem\)\]/);
  assert.match(html, /w-\[calc\(100vw-1\.5rem\)\]/);
  assert.match(html, /max-sm:h-dvh/);
  assert.match(html, /max-sm:rounded-none/);
});

test('Modal flush body has no padding and no scroll', () => {
  const html = render({ size: 'full', flush: true });
  assert.doesNotMatch(html, /overflow-y-auto/);
  assert.doesNotMatch(html, /\bp-4\b[^"]*overscroll/);
  assert.match(html, /flex min-h-0 flex-1 flex-col overflow-hidden/);
  assert.match(html, /--pad:0px/);
});

test('Modal close button is a 44px square under a coarse pointer', () => {
  assert.match(render({}), /aria-label="Close"[^>]*pointer-coarse:size-11/);
});

test('Button size icon is a square that grows to 44px under a coarse pointer', () => {
  const html = renderToStaticMarkup(
    createElement(Button, { size: 'icon', type: 'button', 'aria-label': 'Close' }, 'x'),
  );
  assert.match(html, /\bsize-7 px-0\b/);
  assert.match(html, /pointer-coarse:size-11/);
});
