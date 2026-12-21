import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from './cx.js';
import { Divider } from './Divider.js';
import { Input } from './Input.js';
import { Modal } from './Modal.js';

export interface CommandPaletteItem {
  value: string;
  label: string;
  description?: ReactNode;
  /** Before the label: an icon, a status dot. */
  leading?: ReactNode;
  /** At the right edge: a time, a shortcut. */
  trailing?: ReactNode;
  /** A heading drawn above the first item of each run of the same group. */
  group?: string;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  /** The dialog title and the search field's accessible name. */
  title: string;
  query: string;
  onQueryChange: (query: string) => void;
  /** Already filtered and ranked by the caller, in display order. */
  items: CommandPaletteItem[];
  /** Enter on the highlighted item, or a click. The palette does not close itself. */
  onSelect: (value: string) => void;
  placeholder?: string;
  /** In place of the list when no item is given. */
  empty?: ReactNode;
}

export function CommandPalette({
  open,
  onClose,
  title,
  query,
  onQueryChange,
  items,
  onSelect,
  placeholder,
  empty,
}: CommandPaletteProps) {
  const listId = useId();
  const optionId = (index: number) => `${listId}-${String(index)}`;
  const [active, setActive] = useState(0);
  const fieldRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const itemsKey = items.map((item) => item.value).join('\0');
  const [seenKey, setSeenKey] = useState(itemsKey);
  if (seenKey !== itemsKey) {
    setSeenKey(itemsKey);
    setActive(0);
  }
  const current = Math.min(active, items.length - 1);

  // Passive, after Modal's showModal(), which would otherwise leave focus on the close button.
  useEffect(() => {
    if (open) fieldRef.current?.querySelector('input')?.focus();
  }, [open]);

  useEffect(() => {
    if (open) listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [open, current]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || items.length === 0) return;
    const last = items.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: current >= last ? 0 : current + 1,
      ArrowUp: current <= 0 ? last : current - 1,
      Home: 0,
      End: last,
    };
    const next = moves[e.key];
    if (next !== undefined) {
      e.preventDefault();
      setActive(next);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = items[current];
      if (item) onSelect(item.value);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={title} flush className="fade-in">
      <div ref={fieldRef} className="p-2">
        <Input
          hideLabel
          label={title}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-expanded
          aria-autocomplete="list"
          aria-controls={listId}
          aria-activedescendant={items[current] ? optionId(current) : undefined}
          placeholder={placeholder}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={onKeyDown}
        />
      </div>
      <Divider />
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={title}
        className="styled-scrollbar flex h-[min(24rem,55dvh)] flex-col overflow-y-auto overscroll-contain p-1"
      >
        {items.length === 0 ? (
          <div className="px-3 py-2 text-caption text-text-dim">{empty ?? 'No matches'}</div>
        ) : null}
        {items.map((item, index) => (
          <div key={item.value} className="contents">
            {item.group && item.group !== items[index - 1]?.group ? (
              <div role="presentation" className="px-2 pt-2 pb-1 text-caption text-text-mute">
                {item.group}
              </div>
            ) : null}
            <div
              id={optionId(index)}
              role="option"
              aria-selected={index === current}
              aria-setsize={items.length}
              aria-posinset={index + 1}
              onPointerMove={() => {
                if (index !== current) setActive(index);
              }}
              onClick={() => onSelect(item.value)}
              className={cx(
                'flex min-h-8 shrink-0 cursor-default items-center gap-3 rounded-control px-2 py-1 text-body text-text pointer-coarse:min-h-11',
                index === current && 'bg-surface',
              )}
            >
              {item.leading ? <span className="flex shrink-0 items-center">{item.leading}</span> : null}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{item.label}</span>
                {item.description ? (
                  <span className="truncate text-caption text-text-dim">{item.description}</span>
                ) : null}
              </span>
              {item.trailing ? (
                <span className="shrink-0 text-caption whitespace-nowrap text-text-dim">{item.trailing}</span>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
