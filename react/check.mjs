import { readFileSync, readdirSync } from 'node:fs';
import { check as checkTokens } from '../tokens/build.mjs';

/**
 * Enforces the rules in AGENTS.md. Each check exists because the pattern it
 * flags has either already been written against this library, or would fork
 * the design system silently.
 */
const errors = [];
const MONO_SITES = new Set([
  'Banner.tsx',
  'CodeBlock.tsx',
  'CopyField.tsx',
  'CronInput.tsx',
  'Input.tsx',
  'Markdown.tsx',
  'SecretField.tsx',
]);
const src = readdirSync('src').filter((f) => f.endsWith('.tsx'));

for (const f of src) {
  const text = readFileSync(`src/${f}`, 'utf8');
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    // Annotated exemption: 'hex-ok: reason' covers the next line, 'hex-ok x2' the next two.
    if (/hex-ok x2/.test(lines[i - 2] ?? '') || /hex-ok/.test(lines[i - 1] ?? '')) return;
    const at = `src/${f}:${i + 1}`;
    // "Everything comes from a token in styles.css. No literal hex in component files."
    if (/#[0-9a-fA-F]{3,8}\b/.test(line) && !line.trim().startsWith('//')) {
      errors.push(`${at}: literal hex colour - use a token from styles.css`);
    }
    // "One focus language everywhere": components must not clear or restyle the global ring.
    if (/outline-none|focus:outline|focus-visible:(ring|outline)/.test(line)) {
      errors.push(`${at}: bespoke focus styling - the global :focus-visible ring is the only one`);
    }
    // Depth is fill, never shadow. The Modal backdrop scrim is a smoke fill, not a shadow.
    if (/shadow-(sm|md|lg|xl|2xl)\b/.test(line)) {
      errors.push(`${at}: box shadow - depth is fill, never shadow`);
    }
    // Mono is for machine strings only; a label, a name, a time or a count is sans.
    if (/font-mono/.test(line) && !MONO_SITES.has(f)) {
      errors.push(
        `${at}: font-mono outside a machine-string site - sans, or tabular-nums for digits`,
      );
    }
  });
}

// Every exported component has a catalog page; the design system cannot lag the library.
// Type re-exports and non-visual helpers are the carve-outs.
const NON_VISUAL = new Set([
  'cx',
  'mirageImage',
  'markFavicon',
  'tipAnchor',
  'cronRuns',
  'describeCron',
  'parseCronField',
  'formatCronRun',
  'formatCronRelative',
  'toast',
  'dismissAllToasts',
  'LOG_LEVELS',
]);
const index = readFileSync('src/index.ts', 'utf8');
const exported = [...index.matchAll(/export \{\s*([^}]+)\}/g)]
  .flatMap(([, names]) => names.split(','))
  .map((n) => n.trim())
  .filter((n) => n && !n.startsWith('type ') && !NON_VISUAL.has(n));
const pages = readFileSync('../catalog/src/pages.tsx', 'utf8');
// Parts of one component share its page: SettingGroup and SettingList are SettingRow's.
const PARTS = {
  SettingGroup: 'SettingRow',
  SettingList: 'SettingRow',
  ReorderGrip: 'ReorderList',
  StatStrip: 'Stat',
};
for (const exportedName of exported) {
  const name = PARTS[exportedName] ?? exportedName;
  // Subcomponents (Menu.Item) live on their parent's page; only top-level exports need one.
  if (
    !new RegExp(`title: '${name}[ ']|<${name}Page`).test(pages) &&
    !pages.includes(`${name}Page`)
  ) {
    errors.push(`src/index.ts: ${name} is exported but has no page in catalog/src/pages.tsx`);
  }
}

// A button without a type submits any form it sits in (a MultiSelect Clear started a sim inside
// FormDialog). Every library button states its type; 'type-ok: reason' on the line above exempts.
for (const f of src) {
  const lines = readFileSync(`src/${f}`, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (!/<(button|Button|ActionButton|ConfirmButton)\b/.test(line)) return;
    if (/type-ok/.test(lines[i - 1] ?? '')) return;
    const tag = lines
      .slice(i, i + 40)
      .join('\n')
      .split(/(?<!=)>/)[0];
    if (!/\btype=/.test(tag)) errors.push(`src/${f}:${i + 1}: button without a type - add type="button"`);
  });
}

// Every tooltip is the Tooltip component (or tipAnchor): a native title= on a DOM element is
// the browser's own yellow box, late, unstyled and invisible to touch. Component props named
// title (Alert, Section, PageHeader) are headings, not tooltips, and are not matched here.
for (const file of [
  ...readdirSync('src').map((f) => `src/${f}`),
  ...readdirSync('../catalog/src').map((f) => `../catalog/src/${f}`),
]) {
  if (!file.endsWith('.tsx')) continue;
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/<([a-z][a-z0-9]*)[^>]*?title=/gs)) {
    errors.push(`${file}: native title= on <${m[1]}> - use Tooltip`);
  }
}

// A Badge inside a hand-written button or link takes the button's line box and sits off its
// neighbours. The interactive form is Badge's own `onClick` or `href`.
for (const file of [
  ...src.map((f) => `src/${f}`),
  ...readdirSync('../catalog/src').filter((f) => f.endsWith('.tsx')).map((f) => `../catalog/src/${f}`),
]) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/<(button|a)\b(?:[^>]|=>)*>\s*<Badge\b/g)) {
    const line = text.slice(0, m.index).split('\n').length;
    errors.push(`${file}:${line}: Badge inside <${m[1]}> - use <Badge onClick> or <Badge href>`);
  }
}

errors.push(...checkTokens());

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} design-rule violation(s).`);
  process.exit(1);
}
console.log(`check: ${src.length} components, ${exported.length} exports paged, all rules hold`);
