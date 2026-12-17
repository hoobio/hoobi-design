import type { HTMLAttributes, ReactNode } from 'react';
import { Badge } from './Badge.js';
import { Button } from './Button.js';
import { Checkbox } from './Checkbox.js';
import { cx } from './cx.js';
import { ChevronIcon } from './icons.js';
import { Popover } from './Popover.js';

export interface MultiSelectOption {
  value: string;
  label: ReactNode;
  iconUrl?: string;
  /** Shown in the disabled style and never selectable; a value of it in `value` is ignored. */
  disabled?: boolean;
  /** Makes this option a group: a tri-state row that selects or clears its children. Its own value is never in `value`. One level only. */
  children?: MultiSelectOption[];
}

export interface MultiSelectProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  label: string;
  options: MultiSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  /** Shown when nothing is selected; defaults to label. */
  placeholder?: string;
  /** Rendered at the bottom of the open panel, below the options, above nothing else. For an action such as a manage link. */
  footer?: ReactNode;
}

export function toggleGroupValues(members: string[], selected: string[]): string[] {
  return members.every((v) => selected.includes(v))
    ? selected.filter((v) => !members.includes(v))
    : [...selected, ...members.filter((v) => !selected.includes(v))];
}

export function MultiSelect({
  label,
  options,
  value,
  onChange,
  placeholder,
  footer,
  className,
  ...rest
}: MultiSelectProps) {
  const leaves = options.flatMap((o) => o.children ?? [o]);
  const selected = value.filter((v) => !leaves.some((o) => o.value === v && o.disabled));
  const commit = (next: string[]) => {
    const known = leaves.filter((o) => next.includes(o.value)).map((o) => o.value);
    const unknown = next.filter((v) => !leaves.some((o) => o.value === v));
    onChange([...known, ...unknown]);
  };
  const toggle = (optionValue: string) => {
    commit(
      selected.includes(optionValue)
        ? selected.filter((v) => v !== optionValue)
        : [...selected, optionValue],
    );
  };
  const toggleGroup = (group: MultiSelectOption) => {
    const members = (group.children ?? []).filter((o) => !o.disabled).map((o) => o.value);
    commit(toggleGroupValues(members, selected));
  };
  const row = (option: MultiSelectOption) => (
    <Checkbox
      key={option.value}
      className={cx('w-full rounded-control px-2.5', !option.disabled && 'hover:bg-surface')}
      checked={selected.includes(option.value)}
      disabled={option.disabled}
      onChange={() => {
        toggle(option.value);
      }}
      label={
        option.iconUrl ? (
          <span className="inline-flex items-center gap-2">
            <img src={option.iconUrl} alt="" className="size-4 shrink-0" />
            {option.label}
          </span>
        ) : (
          option.label
        )
      }
    />
  );
  const groupRow = (group: MultiSelectOption, children: MultiSelectOption[]) => {
    const members = children.filter((o) => !o.disabled);
    const picked = members.filter((o) => selected.includes(o.value)).length;
    return (
      <div key={group.value} className="flex flex-col gap-1">
        <Checkbox
          className="w-full rounded-control px-2.5 hover:bg-surface"
          checked={members.length > 0 && picked === members.length}
          indeterminate={picked > 0 && picked < members.length}
          disabled={members.length === 0}
          onChange={() => {
            toggleGroup(group);
          }}
          label={group.label}
        />
        <div
          role="group"
          aria-label={typeof group.label === 'string' ? group.label : undefined}
          className="flex flex-col gap-1 pl-6"
        >
          {children.map(row)}
        </div>
      </div>
    );
  };

  return (
    <Popover
      label={label}
      className={className}
      {...rest}
      trigger={(props) => (
        <button
          type="button"
          className="flex h-8 w-full min-w-0 items-center justify-between gap-2 rounded-control bg-chip pr-2.5 pl-3 text-body text-text"
          {...props}
        >
          <span className="min-w-0 truncate">{selected.length > 0 ? label : (placeholder ?? label)}</span>
          <span className="flex shrink-0 items-center gap-1.5">
            {selected.length > 0 ? (
              <Badge tone="accent" size="md">
                {selected.length}
              </Badge>
            ) : null}
            <ChevronIcon
              className={cx(
                'size-3 text-text-mute transition-transform duration-150 ease-standard',
                props['aria-expanded'] ? '-rotate-90' : 'rotate-90',
              )}
            />
          </span>
        </button>
      )}
    >
      <div className="flex flex-col gap-1">
        {options.map((option) => (option.children ? groupRow(option, option.children) : row(option)))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-start"
          disabled={selected.length === 0}
          onClick={() => {
            onChange([]);
          }}
        >
          Clear
        </Button>
      </div>
      {footer ? <div className="border-t border-bg px-2.5 pt-2">{footer}</div> : null}
    </Popover>
  );
}
