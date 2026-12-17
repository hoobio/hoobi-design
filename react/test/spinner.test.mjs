import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Spinner } from '../dist/Spinner.js';

test('a spinner cannot be squashed by a flex row', () => {
  const out = renderToStaticMarkup(createElement(Spinner));
  assert.match(out, /shrink-0/);
  assert.match(out, /aspect-square/);
});
