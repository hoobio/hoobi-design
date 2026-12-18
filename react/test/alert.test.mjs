import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Alert } from '../dist/Alert.js';

const html = (props, children = 'body') => renderToStaticMarkup(createElement(Alert, props, children));

test('without onDismiss there is no button and no flex row', () => {
  const out = html({ title: 'T' });
  assert.doesNotMatch(out, /<button/);
  assert.doesNotMatch(out, /flex/);
});

test('onDismiss renders a typed button labelled Dismiss', () => {
  const out = html({ title: 'T', onDismiss: () => undefined });
  assert.match(out, /<button type="button" aria-label="Dismiss"/);
  assert.match(out, /flex items-start/);
});

test('dismissLabel renames the button', () => {
  assert.match(html({ onDismiss: () => undefined, dismissLabel: 'Hide' }), /aria-label="Hide"/);
});

test('danger keeps role alert with a dismiss button', () => {
  assert.match(html({ tone: 'danger', onDismiss: () => undefined }), /role="alert"/);
});
