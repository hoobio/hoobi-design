import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Badge } from '../dist/Badge.js';

const html = (props, children = 'x') => renderToStaticMarkup(createElement(Badge, props, children));
const box = /inline-flex items-center align-middle/;

test('a static badge is an inline-flex span with a fixed height, centred on the line', () => {
  const out = html({});
  assert.match(out, /^<span /);
  assert.match(out, box);
  assert.match(out, /\bh-5\b/);
});

test('onClick renders a typed button with the static chip box', () => {
  const out = html({ onClick: () => undefined });
  assert.match(out, /^<button type="button" /);
  assert.match(out, box);
  assert.match(out, /\bh-5\b/);
  assert.match(out, /min-h-0/);
  assert.match(out, /hover:bg-surface-raised/);
});

test('href renders a link with the static chip box', () => {
  const out = html({ href: '/sessions' });
  assert.match(out, /^<a href="\/sessions" /);
  assert.match(out, box);
  assert.match(out, /\bh-5\b/);
});

test('size sm keeps its height in the interactive form', () => {
  assert.match(html({ size: 'sm', onClick: () => undefined }), /\bh-4\.5\b/);
});

test('a coloured interactive chip brightens on hover', () => {
  const out = html({ color: '#409fff', onClick: () => undefined });
  assert.match(out, /hover:brightness-125/);
  assert.doesNotMatch(out, /hover:bg-surface-raised/);
});

test('a static badge has no hover or pointer styling', () => {
  assert.doesNotMatch(html({}), /cursor-pointer|hover:/);
});
