import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from './cx.js';
import { ChevronIcon } from './icons.js';

export interface ShowMoreProps {
  /** Rendered in full and clipped to a short preview until opened. */
  children: ReactNode;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

/** A long passage behind a fading preview. The caller decides what is long enough to wrap. */
export function ShowMore({ children, defaultOpen = false, onOpenChange, className }: ShowMoreProps) {
  const [open, setOpen] = useState(defaultOpen);
  const box = useRef<HTMLDivElement>(null);
  const from = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    const start = from.current;
    from.current = null;
    if (!el || start === null || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const frame = (height: number) => ({ height: `${String(height)}px`, maxHeight: 'none', overflow: 'clip' });
    el.animate([frame(start), frame(el.offsetHeight)], {
      duration: 333,
      easing: getComputedStyle(el).getPropertyValue('--ease-decelerate') || 'ease-out',
    });
  }, [open]);

  return (
    <div className={cx('flex min-w-0 flex-col items-start gap-1', className)}>
      <div
        ref={box}
        className={cx(
          'w-full min-w-0',
          !open && 'max-h-32 overflow-clip [mask-image:linear-gradient(to_bottom,black_55%,transparent)]',
        )}
      >
        {children}
      </div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          from.current = box.current?.offsetHeight ?? null;
          setOpen(!open);
          onOpenChange?.(!open);
        }}
        className="-ml-1.5 inline-flex min-h-7 items-center gap-1 rounded-control border-0 bg-transparent px-1.5 text-caption-small font-semibold text-current/80 hover:bg-current/15 hover:text-current pointer-coarse:min-h-9"
      >
        <ChevronIcon
          className={cx(
            'size-4 transition-transform duration-250 ease-standard motion-reduce:transition-none',
            open ? '-rotate-90' : 'rotate-90',
          )}
        />
        {open ? 'Show less' : 'Show more'}
      </button>
    </div>
  );
}
