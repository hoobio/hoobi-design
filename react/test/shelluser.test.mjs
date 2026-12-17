import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Shell } from '../dist/Shell.js';

test('the user row chevron sits at the avatar inset, not past it', () => {
  const out = renderToStaticMarkup(
    createElement(Shell.User, { name: 'Alex Hoogeveen-Hill', onSignOut: () => {} }),
  );
  const chevron = out.match(/<svg[^>]*viewBox="0 0 12 12"[^>]*>/)?.[0] ?? '';
  assert.match(chevron, /-mr-0\.5/);
  assert.doesNotMatch(chevron, /\bmr-3\b/);
});
