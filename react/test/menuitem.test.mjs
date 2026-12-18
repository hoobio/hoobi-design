import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Menu } from '../dist/Menu.js';

const render = (props, label = 'Restart') =>
  renderToStaticMarkup(createElement(Menu.Item, { onClick: () => {}, ...props }, label));

test('a disabled row is muted, not-allowed and has no hover fill', () => {
  const out = render({ disabled: true, title: 'why' });
  assert.match(out, /<button[^>]* disabled=""/);
  assert.match(out, /aria-disabled="true"/);
  assert.match(out, /cursor-not-allowed/);
  assert.match(out, /text-text-mute/);
  assert.match(out, /title="why"/);
  assert.doesNotMatch(out, /hover:bg-surface/);
});

test('an enabled row keeps its hover fill and has no aria-disabled', () => {
  const out = render({});
  assert.match(out, /hover:bg-surface/);
  assert.doesNotMatch(out, /aria-disabled|cursor-not-allowed/);
});

test('a description renders as a second muted line beside the icon gutter', () => {
  const out = render({ description: 'Open in VS Code', icon: createElement('i') });
  assert.match(out, /text-caption-small text-text-mute[^>]*>Open in VS Code</);
  assert.match(out, /min-h-10/);
  assert.doesNotMatch(out, /\sh-10[\s"]/);
});

test('a row without a description keeps its fixed height', () => {
  assert.match(render({}), /\sh-10[\s"]/);
});
