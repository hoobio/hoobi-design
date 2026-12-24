import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Markdown } from '../dist/Markdown.js';

const html = (text, props = {}) =>
  renderToStaticMarkup(createElement(Markdown, props, text))
    .replace(/ class="[^"]*"/g, '')
    .replace(/^<div>|<\/div>$/g, '');

test('strong and em, nested', () => {
  assert.equal(
    html("I've read this as **Cyberpunk *Edgerunners*** not _showing_"),
    '<p>I&#x27;ve read this as <strong>Cyberpunk <em>Edgerunners</em></strong> not <em>showing</em></p>',
  );
  assert.equal(html('*a **b** c*'), '<p><em>a <strong>b</strong> c</em></p>');
});

test('unclosed and spaced delimiters stay literal', () => {
  assert.equal(html('**Cyberpunk: Edgerunners II...'), '<p>**Cyberpunk: Edgerunners II...</p>');
  assert.equal(html('5 * 3 * 2'), '<p>5 * 3 * 2</p>');
  assert.equal(html('** not bold**'), '<p>** not bold**</p>');
});

test('underscores inside words stay literal', () => {
  assert.equal(html('set snake_case_name and _a_b'), '<p>set snake_case_name and _a_b</p>');
});

test('paragraphs and line breaks', () => {
  assert.equal(html('one\ntwo\n\nthree'), '<p>one<br/>two</p><p>three</p>');
});

test('lists, with emphasis inside, opened without a blank line', () => {
  assert.equal(
    html('What landed:\n- **Audio:** eng\n* *Subtitles:* none'),
    '<p>What landed:</p><ul><li><strong>Audio:</strong> eng</li><li><em>Subtitles:</em> none</li></ul>',
  );
  assert.equal(
    html('1. **first**\n2. second'),
    '<ol><li><strong>first</strong></li><li>second</li></ol>',
  );
  assert.equal(html('*em* line'), '<p><em>em</em> line</p>');
});

const withClass = (text) =>
  renderToStaticMarkup(createElement(Markdown, {}, text)).replace(/^<div[^>]*>|<\/div>$/g, '');

test('raw tags stay text', () => {
  assert.equal(
    html('<b>raw</b> <script>x</script>'),
    '<p>&lt;b&gt;raw&lt;/b&gt; &lt;script&gt;x&lt;/script&gt;</p>',
  );
});

test('links open in a new tab with noopener', () => {
  assert.equal(
    withClass('see [the docs](https://example.com/a?b=1) now').replace(/ class="[^"]*"/g, ''),
    '<p>see <a href="https://example.com/a?b=1" target="_blank" rel="noopener noreferrer">the docs</a> now</p>',
  );
});

test('bare urls autolink without trailing punctuation', () => {
  const out = html('go to https://example.com/x, or (https://example.com/y).');
  assert.ok(
    out.includes(
      '<a href="https://example.com/x" target="_blank" rel="noopener noreferrer">https://example.com/x</a>,',
    ),
  );
  assert.ok(
    out.includes(
      '(<a href="https://example.com/y" target="_blank" rel="noopener noreferrer">https://example.com/y</a>).',
    ),
  );
  assert.ok(html('<https://example.com>').includes('<a href="https://example.com/"'));
});

test('mailto is linked', () => {
  assert.ok(html('[mail](mailto:a@b.co)').includes('<a href="mailto:a@b.co"'));
});

test('unsafe url schemes are never linked', () => {
  for (const url of [
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    'java\tscript:alert(1)',
    'data:text/html,x',
    'vbscript:x',
    '/relative',
    '//evil.example',
  ]) {
    const out = html(`[click](${url})`);
    assert.ok(!out.includes('<a'), url);
    assert.ok(!out.includes('href'), url);
    assert.ok(out.includes('click'), url);
  }
  assert.equal(html('[click](javascript:alert(1))'), '<p>click</p>');
  assert.ok(!html('<javascript:alert(1)>').includes('<a'));
});

test('headings, hr, blockquote', () => {
  assert.equal(html('# One\n\n###### Six'), '<h1>One</h1><h6>Six</h6>');
  assert.equal(html('a\n\n---\n\nb'), '<p>a</p><hr/><p>b</p>');
  assert.equal(
    html('> quoted **x**\n> more'),
    '<blockquote><p>quoted <strong>x</strong><br/>more</p></blockquote>',
  );
});

test('inline code and fenced code', () => {
  assert.equal(html('use `a < b` here'), '<p>use <code>a &lt; b</code> here</p>');
  const out = html('```ts\nconst a = 1;\n  <b>x</b>\n```');
  assert.ok(out.includes('<code>const a = 1;\n  &lt;b&gt;x&lt;/b&gt;</code>'));
  assert.ok(out.includes('aria-label="Copy code"'));
  assert.ok(!html('`inline`').includes('<button'));
  assert.ok(!html('*not code*').includes('<pre'));
});

test('unterminated fence runs to the end', () => {
  assert.ok(html('```\nabc').includes('<code>abc</code>'));
});

test('nested lists', () => {
  assert.equal(
    html('- a\n  - b\n  - c\n- d'),
    '<ul><li>a<ul><li>b</li><li>c</li></ul></li><li>d</li></ul>',
  );
  assert.equal(
    html('1. one\n   - x\n2. two'),
    '<ol><li>one<ul><li>x</li></ul></li><li>two</li></ol>',
  );
});

test('tables', () => {
  assert.equal(
    html('| a | b |\n|:--|--:|\n| 1 | **2** |'),
    '<div><table><thead><tr><th style="text-align:left">a</th><th style="text-align:right">b</th></tr></thead><tbody><tr><td style="text-align:left">1</td><td style="text-align:right"><strong>2</strong></td></tr></tbody></table></div>',
  );
});

test('strikethrough and escapes', () => {
  assert.equal(html('~~old~~ \\*lit\\*'), '<p><del>old</del> *lit*</p>');
});

test('secondary elements derive from the text colour', () => {
  const out = renderToStaticMarkup(
    createElement(
      Markdown,
      {},
      '> q\n\n---\n\n[a](https://example.com) `c`\n\n| h |\n|---|\n| c |\n\n```\nx\n```',
    ),
  );
  assert.ok(!/text-text|border-border|bg-chip(?!\/)/.test(out));
  assert.ok(out.includes('text-current/85'));
  assert.ok(out.includes('border-current/50'));
  assert.ok(out.includes('border-current/30'));
  assert.ok(out.includes('bg-chip/60'));
  assert.ok(out.includes('[:where(.bg-accent-fill,.bg-accent)_&amp;]:text-current'));
});

test('inline renders a span with no blocks', () => {
  assert.equal(
    renderToStaticMarkup(createElement(Markdown, { inline: true }, 'Linked to **X**')),
    '<span>Linked to <strong class="font-semibold">X</strong></span>',
  );
});

test('collapseCode folds only blocks longer than the limit', () => {
  const out = renderToStaticMarkup(
    createElement(Markdown, { collapseCode: 2 }, '```lua\na\nb\nc\n```\n\n```\nx\ny\n```\n\n```\n1\n2\n3\n```'),
  );
  assert.equal(out.match(/aria-expanded="false"/g)?.length, 2);
  assert.ok(out.includes('3 lines of lua'));
  assert.ok(out.includes('3 lines of code'));
  assert.ok(!out.includes('2 lines of'));
});
