import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { cx } from './cx.js';
import { raiseFlyout } from './flyout.js';

export type ToastTone = 'default' | 'success' | 'warn' | 'danger';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  title: string;
  description?: string;
  tone?: ToastTone;
  /** ms before it leaves. 0 makes it sticky - the person has to dismiss it. */
  duration?: number;
  /** One thing to do about it: "Undo", "View issue". Dismisses the toast when pressed. */
  action?: ToastAction;
}

export interface ToastHandle {
  id: string;
  dismiss: () => void;
}

interface ToastRecord extends ToastOptions {
  id: string;
  duration: number;
  leaving?: boolean;
}

/** Maximum of three toasts visible at once; a fourth reads as a log. */
const MAX = 3;
/** Default time on screen in ms: long enough to read one line, short enough that it does not linger in the corner. */
const DEFAULT_DURATION = 4000;
/** Matches the leave animation, so the node is gone the frame after it finishes. */
const LEAVE_MS = 150;

// A wash over the acrylic, not the fill: as the whole fill a tone tint had nothing opaque under it and the page read through the words.
const TONE_WASHES: Record<ToastTone, string> = {
  default: '',
  success: 'before:bg-success/20',
  warn: 'before:bg-warn/20',
  danger: 'before:bg-danger/20',
};

const TONE_DOTS: Record<ToastTone, string> = {
  default: 'bg-text-mute',
  success: 'bg-success',
  warn: 'bg-warn',
  danger: 'bg-danger',
};

/**
 * A module-level store rather than a context: a toast is fired from an event handler, a
 * poll callback, a websocket message - places that have no component to hang a hook off.
 * The app mounts one Toaster; everything else just calls toast().
 */
let records: ToastRecord[] = [];
const listeners = new Set<() => void>();

function publish(next: ToastRecord[]) {
  records = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function remove(id: string) {
  publish(records.filter((r) => r.id !== id));
}

function startLeaving(id: string) {
  const record = records.find((r) => r.id === id);
  if (!record || record.leaving) return;
  publish(records.map((r) => (r.id === id ? { ...r, leaving: true } : r)));
  setTimeout(() => {
    remove(id);
  }, LEAVE_MS);
}

let counter = 0;

/**
 * Raise a toast. Returns a handle so a long-running job can put up a sticky toast
 * (`duration: 0`) and take it down itself when it finishes.
 */
export function toast(options: ToastOptions): ToastHandle {
  counter += 1;
  const id = `toast-${String(counter)}`;
  const record: ToastRecord = {
    tone: 'default',
    duration: DEFAULT_DURATION,
    ...options,
    id,
  };
  // Drops the oldest toast first, so the newest stays in the position the person is already looking at.
  const kept = records.filter((r) => !r.leaving);
  publish([...kept.slice(Math.max(0, kept.length - (MAX - 1))), record]);
  return {
    id,
    dismiss: () => {
      startLeaving(id);
    },
  };
}

/** Clears the stack. Use on a route change, where the previous page's toasts no longer apply. */
export function dismissAllToasts() {
  for (const record of records) startLeaving(record.id);
}

function ToastItem({ record }: { record: ToastRecord }) {
  const [paused, setPaused] = useState(false);
  const remaining = useRef(record.duration);
  const startedAt = useRef(0);

  useEffect(() => {
    if (!record.duration || paused || record.leaving) return;
    startedAt.current = Date.now();
    const timer = setTimeout(() => {
      startLeaving(record.id);
    }, remaining.current);
    return () => {
      clearTimeout(timer);
      // Bank what has already elapsed, so hovering pauses the timer rather than restarting it:
      // restarting on every hover would mean the toast never expires.
      remaining.current -= Date.now() - startedAt.current;
    };
  }, [paused, record.duration, record.id, record.leaving]);

  const tone = record.tone ?? 'default';
  const hold = () => {
    setPaused(true);
  };
  const release = () => {
    setPaused(false);
  };

  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      onMouseEnter={hold}
      onMouseLeave={release}
      onFocus={hold}
      onBlur={release}
      className={cx(
        'mirage-flyout pointer-events-auto relative isolate flex items-start gap-2.5 rounded-panel p-3',
        "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-panel before:content-['']",
        TONE_WASHES[tone],
        record.leaving ? 'toast-out' : 'toast-in',
      )}
    >
      <span className={cx('mt-1.5 size-1.5 shrink-0 rounded-full', TONE_DOTS[tone])} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-body-strong break-words text-text">{record.title}</span>
        {record.description ? (
          <span
            className={cx(
              'text-caption break-words',
              // The tone wash lightens the fill, which takes the dim caption under 4.5:1, and the description is the line that says what went wrong.
              tone === 'default' ? 'text-text-dim' : 'text-text',
            )}
          >
            {record.description}
          </span>
        ) : null}
        {record.action ? (
          <button
            type="button"
            onClick={() => {
              record.action?.onClick();
              startLeaving(record.id);
            }}
            className="mt-1 self-start rounded-control border-0 bg-transparent text-caption font-medium text-accent-blue hover:text-accent-cyan"
          >
            {record.action.label}
          </button>
        ) : null}
      </div>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => {
          startLeaving(record.id);
        }}
        className="-mt-1 -mr-1 inline-flex size-7 shrink-0 items-center justify-center rounded-control border-0 bg-transparent text-body-large leading-none text-text-dim hover:bg-surface hover:text-text pointer-coarse:size-11"
      >
        &times;
      </button>
    </div>
  );
}

export type ToasterPlacement = 'bottom' | 'top';

export interface ToasterProps {
  /** top pins the stack under the 48px top bar, for pages whose bottom edge holds a composer. */
  placement?: ToasterPlacement;
  className?: string;
}

const PLACEMENTS: Record<ToasterPlacement, string> = {
  bottom: 'top-auto bottom-0 pb-[calc(12px+env(safe-area-inset-bottom))]',
  top: 'top-12 bottom-auto [--toast-shift:-8px]',
};

/**
 * Mount once, near the root. Bottom-right on a desktop where the corner is dead space;
 * full width along the bottom edge on a phone, above the home indicator, since a
 * 320px card in the corner of a 360px screen leaves almost no margin either side.
 */
export function Toaster({ placement = 'bottom', className }: ToasterProps) {
  const items = useSyncExternalStore(
    subscribe,
    () => records,
    () => records,
  );
  // Changes only when toast() is called, so a dismissal does not re-raise the rail.
  const raised = useSyncExternalStore(
    subscribe,
    () => counter,
    () => counter,
  );
  const railRef = useRef<HTMLDivElement>(null);

  // Re-raised on every new toast rather than once on mount: the top layer stacks by the order
  // panels were shown, so a Popover or Menu opened later would otherwise cover the toast.
  useLayoutEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    return raiseFlyout(rail);
  }, [raised]);

  return (
    <div
      ref={railRef}
      // Not aria-live: each toast has its own role, so the region must not announce
      // a second time. pointer-events-none lets the page take clicks through the gaps.
      className={cx(
        'pointer-events-none fixed inset-x-0 z-50 flex flex-col gap-2 p-3 md:left-auto md:w-90 md:p-4',
        PLACEMENTS[placement],
        // Cancels the UA styling the top-layer `popover` attribute brings: its `inset: 0`,
        // `fit-content` width, auto margin, default border, opaque fill and scroll container.
        'm-0 w-full overflow-visible border-0 bg-transparent',
        className,
      )}
    >
      {items.map((record) => (
        <ToastItem key={record.id} record={record} />
      ))}
    </div>
  );
}
