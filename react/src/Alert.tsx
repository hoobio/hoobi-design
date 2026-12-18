import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from './cx.js';
import { DismissIcon } from './icons.js';

export type AlertTone = 'info' | 'success' | 'warn' | 'danger';

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: AlertTone;
  title?: ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
}

const TONES: Record<AlertTone, string> = {
  info: 'bg-info/15 text-info',
  success: 'bg-success/15 text-success',
  warn: 'bg-warn/15 text-warn',
  danger: 'bg-danger/15 text-danger',
};

export function Alert({
  tone = 'info',
  title,
  onDismiss,
  dismissLabel = 'Dismiss',
  className,
  children,
  ...rest
}: AlertProps) {
  const content = (
    <>
      {title ? <div className="text-body-strong">{title}</div> : null}
      {children ? <div className="text-text-dim">{children}</div> : null}
    </>
  );
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cx(
        'rounded-control p-3 text-body break-words',
        onDismiss && 'flex items-start gap-2',
        TONES[tone],
        className,
      )}
      {...rest}
    >
      {onDismiss ? <div className="min-w-0 flex-1">{content}</div> : content}
      {onDismiss ? (
        <button
          type="button"
          aria-label={dismissLabel}
          onClick={onDismiss}
          className="inline-flex size-5 shrink-0 items-center justify-center rounded-control border-0 bg-transparent p-0 text-text-dim hover:text-text pointer-coarse:size-8"
        >
          <DismissIcon className="size-4" />
        </button>
      ) : null}
    </div>
  );
}
