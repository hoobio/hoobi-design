import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Badge } from './Badge.js';
import { edgeOption, stepOption } from './ColumnSelect.js';
import { cx } from './cx.js';
import { FieldLabel } from './FieldLabel.js';
import { FLYOUT_RESET, placePanel, raiseFlyout } from './flyout.js';
import { CheckIcon, ChevronIcon, DismissIcon, SearchIcon } from './icons.js';

export interface ComboboxOption {
  value: string;
  /** Shown in the field once picked, and what the default filter matches. */
  label: string;
  /** Drawn in the row in place of the label text: a coloured or decorated name. */
  labelNode?: ReactNode;
  description?: ReactNode;
  /** Before the label: an avatar, an icon. */
  leading?: ReactNode;
  /** At the right edge: a status, a count. */
  trailing?: ReactNode;
  disabled?: boolean;
}

interface ComboboxBaseProps {
  options: ComboboxOption[];
  label?: ReactNode;
  info?: string;
  error?: ReactNode;
  hideLabel?: boolean;
  placeholder?: string;
  /** Focus the field on mount. In a FormDialog it wins over the first field once the dialog opens. */
  autoFocus?: boolean;
  disabled?: boolean;
  id?: string;
  'aria-label'?: string;
  /** Controlled query: pass with onQueryChange, or leave unset and the field holds it. */
  query?: string;
  onQueryChange?: (query: string) => void;
  /** Whether an option matches the query, called for every option even when the query is empty. Default: the label contains it, ignoring case. */
  filter?: (option: ComboboxOption, query: string) => boolean;
  /** Above the list inside the flyout: filter chips, a segmented control. */
  filters?: ReactNode;
  /** In place of the list when no option matches. */
  empty?: ReactNode;
  /** Below the list inside the flyout: a count, an action. */
  footer?: ReactNode;
  className?: string;
}

export interface ComboboxSingleProps extends ComboboxBaseProps {
  multiple?: false;
  value: string | undefined;
  onChange: (value: string) => void;
  /** A clear button in the field while a value is set; it calls onChange with an empty string. */
  clearable?: boolean;
}

export interface ComboboxMultipleProps extends ComboboxBaseProps {
  /** Picking toggles an option and keeps the flyout open. */
  multiple: true;
  value: string[];
  onChange: (value: string[]) => void;
}

export type ComboboxProps = ComboboxSingleProps | ComboboxMultipleProps;

export const COMBOBOX_PAGE = 50;
const PANEL_CAP = '32rem';
const LOAD_AHEAD_PX = 200;

export function matchLabel(option: ComboboxOption, query: string): boolean {
  return option.label.toLowerCase().includes(query.trim().toLowerCase());
}

export function filterOptions(
  options: ComboboxOption[],
  query: string,
  filter: (option: ComboboxOption, query: string) => boolean = matchLabel,
): ComboboxOption[] {
  return options.filter((option) => filter(option, query));
}

/** How many leading rows are mounted: the loaded pages, stretched to reach the active row. */
export function renderedCount(total: number, limit: number, active: number): number {
  return Math.min(total, Math.max(limit, active + 1));
}

export function Combobox(props: ComboboxProps) {
  const {
    options,
    label,
    info,
    error,
    hideLabel = false,
    placeholder,
    autoFocus,
    disabled,
    id,
    'aria-label': ariaLabel,
    query: controlledQuery,
    onQueryChange,
    filter,
    filters,
    empty,
    footer,
    className,
  } = props;
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  const listId = `${inputId}-list`;
  const infoId = `${inputId}-info`;
  const optionId = (index: number) => `${listId}-${String(index)}`;
  const [ownQuery, setOwnQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [limit, setLimit] = useState(COMBOBOX_PAGE);
  const [width, setWidth] = useState(0);
  const [place, setPlace] = useState({ top: 0, left: 0, maxHeight: PANEL_CAP });
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const query = controlledQuery ?? ownQuery;
  const shown = filterOptions(options, query, filter);
  const selectedValues = props.multiple
    ? props.value
    : props.value === undefined
      ? []
      : [props.value];
  const isSelected = (option: ComboboxOption) => selectedValues.includes(option.value);
  const selectedLabels = options.filter(isSelected).map((option) => option.label);
  const showClear =
    !props.multiple && props.clearable === true && !disabled && !!props.value;

  const shownKey = shown.map((option) => option.value).join('\0');
  const [seenKey, setSeenKey] = useState(shownKey);
  if (seenKey !== shownKey) {
    setSeenKey(shownKey);
    setActive(edgeOption(shown, false));
    setLimit(COMBOBOX_PAGE);
  }

  const setQuery = (next: string) => {
    setOwnQuery(next);
    onQueryChange?.(next);
  };

  const show = () => {
    if (open) return;
    const selectedIndex = shown.findIndex((option) => !option.disabled && isSelected(option));
    setWidth(inputRef.current?.offsetWidth ?? 0);
    setActive(selectedIndex >= 0 ? selectedIndex : edgeOption(shown, false));
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  const pick = (index: number) => {
    const option = shown[index];
    if (!option || option.disabled) return;
    if (props.multiple) {
      const next = isSelected(option)
        ? props.value.filter((v) => v !== option.value)
        : [...props.value, option.value];
      props.onChange(next);
      return;
    }
    close();
    if (option.value !== props.value) props.onChange(option.value);
  };

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    const lower = raiseFlyout(panel);
    const position = () => {
      const anchor = inputRef.current?.getBoundingClientRect();
      if (anchor) setPlace(placePanel(anchor, panel, undefined, PANEL_CAP));
    };
    position();
    const resize = new ResizeObserver(position);
    resize.observe(panel);
    window.addEventListener('scroll', position, true);
    window.addEventListener('resize', position);
    return () => {
      resize.disconnect();
      window.removeEventListener('scroll', position, true);
      window.removeEventListener('resize', position);
      lower();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const dismiss = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    window.addEventListener('pointerdown', dismiss);
    return () => {
      window.removeEventListener('pointerdown', dismiss);
    };
  });

  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const moves: Record<string, () => number> = {
      ArrowDown: () => stepOption(shown, active, 1),
      ArrowUp: () => stepOption(shown, active, -1),
      Home: () => edgeOption(shown, false),
      End: () => edgeOption(shown, true),
    };
    const move = moves[e.key];
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        show();
      }
      return;
    }
    if (move) {
      e.preventDefault();
      setActive(move());
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pick(active);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };

  const mounted = renderedCount(shown.length, limit, active);

  return (
    <div
      ref={rootRef}
      className={cx('flex min-w-0 flex-col gap-1', className)}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) close();
      }}
    >
      {label ? (
        <FieldLabel
          htmlFor={inputId}
          info={info}
          infoId={infoId}
          className={hideLabel ? 'sr-only' : undefined}
        >
          {label}
        </FieldLabel>
      ) : null}
      <div className="relative flex min-w-0">
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-2 my-auto size-4 text-text-mute"
        />
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          autoComplete="off"
          autoFocus={autoFocus}
          data-autofocus={autoFocus ? '' : undefined}
          aria-label={ariaLabel}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && shown[active] ? optionId(active) : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={info ? infoId : undefined}
          disabled={disabled}
          value={open ? query : selectedLabels.join(', ')}
          placeholder={(open && selectedLabels.join(', ')) || placeholder}
          onChange={(e) => {
            setQuery(e.target.value);
            show();
          }}
          onClick={show}
          onKeyDown={onKeyDown}
          className={cx(
            'h-8 w-full min-w-0 truncate rounded-control pl-8 text-body text-text placeholder:text-text-mute disabled:opacity-50',
            (props.multiple && selectedValues.length > 0) || showClear ? 'pr-14' : 'pr-8',
            error ? 'bg-danger/15' : 'bg-chip',
          )}
        />
        <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center gap-1.5">
          {props.multiple && selectedValues.length > 0 ? (
            <Badge tone="accent" size="md">
              {selectedValues.length}
            </Badge>
          ) : null}
          {showClear ? (
            <button
              type="button"
              aria-label="Clear"
              onClick={() => {
                close();
                props.onChange('');
                inputRef.current?.focus();
              }}
              className="pointer-events-auto flex size-5 items-center justify-center rounded-control border-0 bg-transparent p-0 text-text-dim hover:text-text"
            >
              <DismissIcon className="size-4" />
            </button>
          ) : null}
          <ChevronIcon
            aria-hidden
            className={cx(
              'size-3 text-text-mute transition-transform duration-150 ease-standard',
              open ? '-rotate-90' : 'rotate-90',
            )}
          />
        </span>
      </div>
      {error ? <p className="text-caption text-danger">{error}</p> : null}
      {open ? (
        <div
          ref={panelRef}
          onMouseDown={(e) => {
            e.preventDefault();
          }}
          style={{ ...FLYOUT_RESET, overflowY: 'hidden', ...place, width } as CSSProperties}
          className="mirage-flyout fade-in fixed z-50 flex min-w-72 max-w-[calc(100vw-2rem)] flex-col rounded-panel shadow-flyout"
        >
          {filters ? <div className="shrink-0 p-2 pb-1">{filters}</div> : null}
          <div
            ref={listRef}
            id={listId}
            role="listbox"
            aria-multiselectable={props.multiple ? true : undefined}
            aria-labelledby={label ? inputId : undefined}
            aria-label={label ? undefined : ariaLabel}
            onScroll={(e) => {
              const list = e.currentTarget;
              if (
                mounted < shown.length &&
                list.scrollTop + list.clientHeight > list.scrollHeight - LOAD_AHEAD_PX
              )
                setLimit(mounted + COMBOBOX_PAGE);
            }}
            className="flex max-h-84 min-h-0 flex-col overflow-y-auto p-1"
          >
            {shown.slice(0, mounted).map((option, index) => (
              <ComboboxRow
                key={option.value}
                id={optionId(index)}
                option={option}
                index={index}
                total={shown.length}
                active={index === active}
                selected={isSelected(option)}
                multiple={props.multiple === true}
                onHover={setActive}
                onPick={pick}
              />
            ))}
          </div>
          {shown.length === 0 ? (
            <div className="px-3 pb-3 text-caption text-text-dim">{empty ?? 'No matches'}</div>
          ) : null}
          {footer ? (
            <div className="shrink-0 bg-surface px-3 py-2 text-caption text-text-dim">{footer}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export interface ComboboxRowProps {
  id: string;
  option: ComboboxOption;
  index: number;
  total: number;
  active: boolean;
  selected: boolean;
  multiple: boolean;
  onHover: (index: number) => void;
  onPick: (index: number) => void;
}

export function ComboboxRow({
  id,
  option,
  index,
  total,
  active,
  selected,
  multiple,
  onHover,
  onPick,
}: ComboboxRowProps) {
  return (
    <div
      id={id}
      role="option"
      aria-selected={selected}
      aria-disabled={option.disabled ? true : undefined}
      aria-setsize={total}
      aria-posinset={index + 1}
      onPointerMove={() => {
        if (!option.disabled && !active) onHover(index);
      }}
      onClick={() => {
        onPick(index);
      }}
      className={cx(
        'flex min-h-8 shrink-0 cursor-default items-center gap-3 rounded-control px-2 py-1 text-body pointer-coarse:min-h-11',
        option.disabled
          ? 'text-text-mute'
          : active
            ? 'bg-surface text-text'
            : selected && !multiple
              ? 'bg-chip text-text'
              : 'text-text',
      )}
    >
      {multiple ? (
        <CheckIcon
          aria-hidden
          className={cx('size-4 shrink-0 text-accent', !selected && 'invisible')}
        />
      ) : null}
      {option.leading ? <span className="flex shrink-0 items-center">{option.leading}</span> : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{option.labelNode ?? option.label}</span>
        {option.description ? (
          <span className="truncate text-caption text-text-dim">{option.description}</span>
        ) : null}
      </span>
      {option.trailing ? (
        <span className="shrink-0 text-caption whitespace-nowrap text-text-dim">
          {option.trailing}
        </span>
      ) : null}
    </div>
  );
}
