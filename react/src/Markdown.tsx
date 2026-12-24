import { useState, type ReactNode } from 'react';
import { cx } from './cx.js';
import { useCopy } from './copy.js';
import { CheckIcon, ChevronIcon, CopyIcon } from './icons.js';

export interface MarkdownProps {
  children: string;
  /** Inline formatting only, in a span: for a label or any other one-line slot. */
  inline?: boolean;
  /** Caption sets the text one step smaller and scales headings, tables and code blocks with it. */
  size?: 'body' | 'caption';
  /** Fenced code blocks longer than this many lines fold to one "n lines of lang" row that opens them. */
  collapseCode?: number;
  className?: string;
}

type Inline =
  | string
  | { tag: 'strong' | 'em' | 'del'; children: Inline[] }
  | { tag: 'code'; text: string }
  | { tag: 'a'; href: string; children: Inline[] };
type Align = 'left' | 'center' | 'right' | undefined;
type Block =
  | { tag: 'p'; lines: Inline[][] }
  | { tag: 'h'; level: number; content: Inline[] }
  | { tag: 'code'; lang: string; code: string }
  | { tag: 'hr' }
  | { tag: 'quote'; blocks: Block[] }
  | { tag: 'ul' | 'ol'; start: number; items: Block[][] }
  | { tag: 'table'; align: Align[]; head: Inline[][]; rows: Inline[][][] };

const LIST = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
const HR = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const QUOTE = /^ {0,3}>\s?(.*)$/;
const TABLE_SEPARATOR = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/;
const BARE_URL = /^https?:\/\/[^\s<>]+/;
const ANGLE_URL = /^<((?:https?:\/\/|mailto:)[^\s<>]+)>/;
const LINK_DESTINATION = /^\s*(<[^>]*>|\S+)(?:\s+(?:"[^"]*"|'[^']*'))?\s*$/;
const ESCAPABLE = /[\\`*_{}[\]()#+\-.!|~<>]/;
const WORD = /[\p{L}\p{N}]/u;
const SPACE = /\s/;
const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);
const DELIMITERS = ['**', '~~', '*', '_'] as const;
const DELIMITER_TAGS = { '**': 'strong', '~~': 'del', '*': 'em', _: 'em' } as const;

function safeHref(raw: string): string | undefined {
  try {
    const url = new URL(raw.trim());
    return SAFE_PROTOCOLS.has(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function count(s: string, ch: string): number {
  return s.split(ch).length - 1;
}

function trimUrl(url: string): string {
  let end = url.length;
  for (;;) {
    const ch = url[end - 1];
    const head = url.slice(0, end);
    if (ch && '.,;:!?\'"*_~'.includes(ch)) end--;
    else if (ch === ')' && count(head, '(') < count(head, ')')) end--;
    else return head;
  }
}

function opener(s: string, i: number): (typeof DELIMITERS)[number] | undefined {
  const d = DELIMITERS.find((x) => s.startsWith(x, i));
  if (!d) return undefined;
  const next = s[i + d.length];
  if (next === undefined || SPACE.test(next)) return undefined;
  if (d === '_' && WORD.test(s[i - 1] ?? '')) return undefined;
  return d;
}

function closer(s: string, from: number, d: string): number {
  for (let j = from + 1; j < s.length; j++) {
    if (d === '*' && s.startsWith('**', j)) {
      j++;
      continue;
    }
    if (!s.startsWith(d, j) || SPACE.test(s[j - 1] ?? ' ')) continue;
    if (d === '_' && WORD.test(s[j + 1] ?? '')) continue;
    if (d === '**' && s[j + 2] === '*') continue;
    return j;
  }
  return -1;
}

function backtickRun(s: string, from: number, length: number): number {
  for (let j = s.indexOf('`', from); j !== -1;) {
    let k = j;
    while (s[k] === '`') k++;
    if (k - j === length) return j;
    j = s.indexOf('`', k);
  }
  return -1;
}

function link(s: string, i: number): { nodes: Inline[]; end: number } | undefined {
  let depth = 0;
  let close = -1;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '\\') j++;
    else if (s[j] === '[') depth++;
    else if (s[j] === ']' && --depth === 0) {
      close = j;
      break;
    }
  }
  if (close < 0 || s[close + 1] !== '(') return undefined;
  depth = 1;
  let end = -1;
  for (let j = close + 2; j < s.length; j++) {
    if (s[j] === '(') depth++;
    else if (s[j] === ')' && --depth === 0) {
      end = j;
      break;
    }
  }
  const destination = end < 0 ? null : LINK_DESTINATION.exec(s.slice(close + 2, end));
  if (!destination || end < 0) return undefined;
  const target = (destination[1] ?? '').replace(/^<|>$/g, '');
  const children = spans(s.slice(i + 1, close), false);
  const href = safeHref(target);
  return { nodes: href ? [{ tag: 'a', href, children }] : children, end: end + 1 };
}

function spans(s: string, linking = true): Inline[] {
  const out: Inline[] = [];
  let text = '';
  const flush = () => {
    if (text) out.push(text);
    text = '';
  };
  for (let i = 0; i < s.length;) {
    const c = s[i];
    const next = s[i + 1] ?? '';
    if (c === '\\' && ESCAPABLE.test(next)) {
      text += next;
      i += 2;
      continue;
    }
    if (c === '`') {
      const ticks = /^`+/.exec(s.slice(i))?.[0] ?? '`';
      const end = backtickRun(s, i + ticks.length, ticks.length);
      if (end < 0) {
        text += ticks;
        i += ticks.length;
      } else {
        flush();
        const raw = s.slice(i + ticks.length, end);
        const padded = raw.length > 1 && raw.startsWith(' ') && raw.endsWith(' ') && raw.trim();
        out.push({ tag: 'code', text: padded ? raw.slice(1, -1) : raw });
        i = end + ticks.length;
      }
      continue;
    }
    if (linking && c === '[') {
      const found = link(s, i);
      if (found) {
        flush();
        out.push(...found.nodes);
        i = found.end;
        continue;
      }
    }
    if (linking && c === '<') {
      const angle = ANGLE_URL.exec(s.slice(i));
      const href = safeHref(angle?.[1] ?? '');
      if (angle && href) {
        flush();
        out.push({ tag: 'a', href, children: [angle[1] ?? href] });
        i += angle[0].length;
        continue;
      }
    }
    if (linking && c === 'h' && !WORD.test(s[i - 1] ?? '')) {
      const url = BARE_URL.exec(s.slice(i));
      const trimmed = url ? trimUrl(url[0]) : '';
      const href = safeHref(trimmed);
      if (href) {
        flush();
        out.push({ tag: 'a', href, children: [trimmed] });
        i += trimmed.length;
        continue;
      }
    }
    const d = opener(s, i);
    const end = d ? closer(s, i + d.length, d) : -1;
    if (d && end > 0) {
      flush();
      out.push({ tag: DELIMITER_TAGS[d], children: spans(s.slice(i + d.length, end), linking) });
      i = end + d.length;
    } else {
      text += c;
      i++;
    }
  }
  flush();
  return out;
}

function indentOf(line: string): number {
  return line.length - line.trimStart().length;
}

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replace(/\\\|/g, '|'));
}

function alignOf(cell: string): Align {
  const left = cell.startsWith(':');
  const right = cell.endsWith(':');
  return left && right ? 'center' : right ? 'right' : left ? 'left' : undefined;
}

function tableStart(src: string[], i: number): boolean {
  const head = src[i] ?? '';
  const separator = src[i + 1];
  return (
    head.includes('|') &&
    separator !== undefined &&
    TABLE_SEPARATOR.test(separator) &&
    splitRow(head).length === splitRow(separator).length
  );
}

function startsBlock(src: string[], i: number): boolean {
  const line = src[i] ?? '';
  return (
    FENCE.test(line) ||
    HEADING.test(line) ||
    HR.test(line) ||
    QUOTE.test(line) ||
    LIST.test(line) ||
    tableStart(src, i)
  );
}

function firstNonBlank(src: string[], from: number): string | undefined {
  return src.slice(from).find((line) => line.trim());
}

function parseList(src: string[], start: number): { block: Block; next: number } {
  const first = LIST.exec(src[start] ?? '');
  const base = indentOf(src[start] ?? '');
  const ordered = /\d/.test(first?.[2] ?? '');
  const items: string[][] = [];
  let current: string[] | undefined;
  let i = start;
  while (i < src.length) {
    const line = src[i] ?? '';
    const marker = LIST.exec(line);
    if (marker && indentOf(line) <= base + 1) {
      if (/\d/.test(marker[2] ?? '') !== ordered) break;
      current = [marker[3] ?? ''];
      items.push(current);
    } else if (!line.trim()) {
      const next = firstNonBlank(src, i);
      const continues =
        next !== undefined &&
        (indentOf(next) > base + 1 || (LIST.test(next) && indentOf(next) <= base + 1));
      if (!continues || !current) break;
      current.push('');
    } else if (current && indentOf(line) > base + 1) {
      current.push(line.slice(Math.min(indentOf(line), base + 2)));
    } else break;
    i++;
  }
  const number = Number.parseInt(first?.[2] ?? '1', 10);
  return {
    block: {
      tag: ordered ? 'ol' : 'ul',
      start: ordered && Number.isFinite(number) ? number : 1,
      items: items.map(parse),
    },
    next: i,
  };
}

function parse(src: string[]): Block[] {
  const blocks: Block[] = [];
  let i = 0;
  while (i < src.length) {
    const line = src[i] ?? '';
    const fence = FENCE.exec(line);
    const heading = HEADING.exec(line);
    if (!line.trim()) {
      i++;
    } else if (fence) {
      const ticks = fence[1] ?? '```';
      const body: string[] = [];
      for (i++; i < src.length; i++) {
        const t = (src[i] ?? '').trim();
        if (t.length >= ticks.length && t === (ticks[0] ?? '`').repeat(t.length)) break;
        body.push(src[i] ?? '');
      }
      i++;
      blocks.push({ tag: 'code', lang: fence[2] ?? '', code: body.join('\n') });
    } else if (heading) {
      blocks.push({
        tag: 'h',
        level: (heading[1] ?? '#').length,
        content: spans(heading[2] ?? ''),
      });
      i++;
    } else if (HR.test(line)) {
      blocks.push({ tag: 'hr' });
      i++;
    } else if (QUOTE.test(line)) {
      const inner: string[] = [];
      for (let m = QUOTE.exec(src[i] ?? ''); m; m = QUOTE.exec(src[i] ?? '')) {
        inner.push(m[1] ?? '');
        i++;
      }
      blocks.push({ tag: 'quote', blocks: parse(inner) });
    } else if (tableStart(src, i)) {
      const head = splitRow(line);
      const align = splitRow(src[i + 1] ?? '').map(alignOf);
      const rows: string[][] = [];
      for (i += 2; i < src.length && (src[i] ?? '').trim() && (src[i] ?? '').includes('|'); i++) {
        rows.push(splitRow(src[i] ?? ''));
      }
      blocks.push({
        tag: 'table',
        align,
        head: head.map((cell) => spans(cell)),
        rows: rows.map((row) => head.map((_, c) => spans(row[c] ?? ''))),
      });
    } else if (LIST.test(line)) {
      const { block, next } = parseList(src, i);
      blocks.push(block);
      i = next;
    } else {
      const paragraph: Inline[][] = [];
      do {
        paragraph.push(spans((src[i] ?? '').trim()));
        i++;
      } while (i < src.length && (src[i] ?? '').trim() && !startsBlock(src, i));
      blocks.push({ tag: 'p', lines: paragraph });
    }
  }
  return blocks;
}

const LINK_CLASS =
  'text-accent-blue underline underline-offset-2 hover:text-accent-cyan [:where(.bg-accent-fill,.bg-accent)_&]:text-current [:where(.bg-accent-fill,.bg-accent)_&]:hover:text-current';
const QUOTE_TEXT_CLASS = 'text-current/85 [:where(.bg-accent-fill,.bg-accent)_&]:text-current';
const CODE_BG_CLASS = 'bg-chip/60';
const SIZES = {
  body: {
    root: '',
    heading: [
      '',
      'text-body-large',
      'text-body-large',
      'text-body',
      'text-body',
      'text-body',
      'text-body',
    ],
    code: 'text-caption',
    table: 'text-body',
  },
  caption: {
    root: 'text-caption',
    heading: [
      '',
      'text-body',
      'text-body',
      'text-caption',
      'text-caption',
      'text-caption',
      'text-caption',
    ],
    code: 'text-caption-small',
    table: 'text-caption',
  },
};
type Scale = (typeof SIZES)['body'] & { collapseCode?: number | undefined };

function render(nodes: Inline[]): ReactNode[] {
  return nodes.map((node, i) => {
    if (typeof node === 'string') return node;
    switch (node.tag) {
      case 'strong':
        return (
          <strong key={i} className="font-semibold">
            {render(node.children)}
          </strong>
        );
      case 'em':
        return <em key={i}>{render(node.children)}</em>;
      case 'del':
        return <del key={i}>{render(node.children)}</del>;
      case 'code':
        return (
          <code
            key={i}
            className={cx(
              'rounded-control px-1 font-mono text-[0.9em] [overflow-wrap:anywhere]',
              CODE_BG_CLASS,
            )}
          >
            {node.text}
          </code>
        );
      case 'a':
        return (
          <a
            key={i}
            href={node.href}
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CLASS}
          >
            {render(node.children)}
          </a>
        );
    }
  });
}

function lines(rows: Inline[][]): ReactNode[] {
  return rows.flatMap((row, i) =>
    i === 0 ? render(row) : [<br key={`br${i}`} />, ...render(row)],
  );
}

function plain(block: Block): Inline[][] {
  switch (block.tag) {
    case 'p':
      return block.lines;
    case 'h':
      return [block.content];
    case 'code':
      return [[block.code]];
    case 'quote':
      return block.blocks.flatMap(plain);
    case 'ul':
    case 'ol':
      return block.items.flatMap((item) => item.flatMap(plain));
    default:
      return [];
  }
}

function CopyCode({ code }: { code: string }) {
  const { copied, copy } = useCopy();
  const label = copied ? 'Copied' : 'Copy code';
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => {
        copy(code);
      }}
      className="inline-flex h-7 shrink-0 items-center gap-1 rounded-control border-0 bg-transparent px-1.5 text-caption-small text-current/70 hover:bg-current/15 hover:text-current pointer-coarse:h-9 pointer-coarse:px-2.5"
    >
      {copied ? <CheckIcon className="size-4" /> : <CopyIcon className="size-4" />}
      {copied ? 'Copied' : null}
    </button>
  );
}

function CodeFold({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cx('min-w-0 rounded-control', CODE_BG_CLASS)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
        className="flex min-h-7 w-full items-center gap-1.5 rounded-control border-0 bg-transparent px-2 text-left text-caption-small text-current/70 hover:bg-current/15 hover:text-current pointer-coarse:min-h-9"
      >
        <ChevronIcon
          className={cx(
            'size-4 shrink-0 transition-transform duration-250 ease-standard motion-reduce:transition-none',
            open && 'rotate-90',
          )}
        />
        {label}
      </button>
      <div
        className={cx(
          'grid grid-cols-[minmax(0,1fr)] transition-[grid-template-rows] duration-333 ease-decelerate motion-reduce:transition-none',
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
      >
        <div className="min-h-0 min-w-0 overflow-hidden" inert={!open}>
          {children}
        </div>
      </div>
    </div>
  );
}

function renderBlock(block: Block, key: number, scale: Scale): ReactNode {
  const renderChild = (child: Block, k: number) => renderBlock(child, k, scale);
  switch (block.tag) {
    case 'p':
      return <p key={key}>{lines(block.lines)}</p>;
    case 'h': {
      const Tag = `h${String(block.level)}` as 'h1';
      return (
        <Tag key={key} className={cx('font-semibold', scale.heading[block.level])}>
          {render(block.content)}
        </Tag>
      );
    }
    case 'code': {
      const count = block.code.split('\n').length;
      const folds = scale.collapseCode !== undefined && count > scale.collapseCode;
      const full = (
        <div key={key} className={cx('min-w-0 rounded-control', !folds && CODE_BG_CLASS)}>
          <div className="flex items-center justify-between gap-2 pt-1 pr-1 pl-3">
            <span className="font-mono text-caption-small text-current/70">{block.lang}</span>
            <CopyCode code={block.code} />
          </div>
          <pre
            className={cx(
              'styled-scrollbar overflow-x-auto px-3 pt-1 pb-3 font-mono whitespace-pre',
              scale.code,
            )}
          >
            <code>{block.code}</code>
          </pre>
        </div>
      );
      if (!folds) return full;
      return (
        <CodeFold key={key} label={`${String(count)} lines of ${block.lang || 'code'}`}>
          {full}
        </CodeFold>
      );
    }
    case 'hr':
      return <hr key={key} className="border-current/30" />;
    case 'quote':
      return (
        <blockquote
          key={key}
          className={cx(
            'flex flex-col gap-2 border-0 border-l-2 border-solid border-current/50 pl-3',
            QUOTE_TEXT_CLASS,
          )}
        >
          {block.blocks.map(renderChild)}
        </blockquote>
      );
    case 'table':
      return (
        <div key={key} className="styled-scrollbar max-w-full overflow-x-auto">
          <table className={cx('w-full border-collapse', scale.table)}>
            <thead>
              <tr>
                {block.head.map((cell, c) => (
                  <th
                    key={c}
                    style={{ textAlign: block.align[c] }}
                    className="border-0 border-b border-solid border-current/30 px-2 py-1 text-left font-semibold"
                  >
                    {render(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td
                      key={c}
                      style={{ textAlign: block.align[c] }}
                      className="border-0 border-b border-solid border-current/30 px-2 py-1 text-left"
                    >
                      {render(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    default:
      return (
        <block.tag
          key={key}
          start={block.tag === 'ol' && block.start !== 1 ? block.start : undefined}
          className={cx('space-y-1 pl-5', block.tag === 'ul' ? 'list-disc' : 'list-decimal')}
        >
          {block.items.map((item, j) => {
            const [head, ...rest] = item;
            return (
              <li key={j}>
                {head?.tag === 'p' ? lines(head.lines) : head ? renderChild(head, 0) : null}
                {rest.map(renderChild)}
              </li>
            );
          })}
        </block.tag>
      );
  }
}

/**
 * Renders markdown as React nodes, never as HTML: raw tags stay literal text. Links open in a
 * new tab and only http, https and mailto destinations are linked. Colour inherits from the
 * parent, and so does size unless `size` is caption.
 */
export function Markdown({
  children,
  inline = false,
  size = 'body',
  collapseCode,
  className,
}: MarkdownProps) {
  const blocks = parse(children.split(/\r?\n/));
  const scale: Scale = { ...SIZES[size], collapseCode };
  if (inline) {
    return (
      <span className={cx(scale.root, className) || undefined}>{lines(blocks.flatMap(plain))}</span>
    );
  }
  return (
    <div className={cx('flex min-w-0 flex-col gap-2', scale.root, className)}>
      {blocks.map((block, key) => renderBlock(block, key, scale))}
    </div>
  );
}
