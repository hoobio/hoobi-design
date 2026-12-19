import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { cx } from './cx.js';

export type CardTone = 'info' | 'success' | 'warn' | 'danger';

const TONE_FILLS: Record<CardTone, string> = {
  info: 'bg-info/15',
  success: 'bg-success/15',
  warn: 'bg-warn/15',
  danger: 'bg-danger/15',
};

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: ReactNode;
  actions?: ReactNode;
  /**
   * Mirage backdrop scoped to this card: any CSS image (a poster url(...)),
   * blurred and tinted towards surface-raised. The layer becomes the fill.
   */
  mirage?: string;
  /**
   * Tints the whole card as a solid semantic fill instead of surface-raised
   * (e.g. a triage banner). Ignored when `mirage` is also set.
   */
  tone?: CardTone;
  /**
   * false makes this a sliced card: the body runs flush to the edges so content with its
   * own hairlines (DescriptionList, a full-width list) can reach them, and the title
   * becomes its own section above a hairline of page background.
   */
  padded?: boolean;
  /**
   * Moves the actions onto their own wrapping row under the title when beside it the title
   * would get less than 16rem (a phone, or a narrow card with many badges).
   */
  wrapActions?: boolean;
}

export function Card({
  title,
  actions,
  mirage,
  tone,
  padded = true,
  wrapActions = false,
  className,
  style,
  children,
  ...rest
}: CardProps) {
  const header =
    title || actions ? (
      <div
        className={cx(
          'flex items-start justify-between',
          wrapActions ? 'flex-wrap gap-x-3 gap-y-2' : 'gap-3',
          padded ? 'mb-3' : 'border-b border-bg p-4',
        )}
      >
        {title ? (
          <h3
            className={cx(
              'min-w-0 text-body-strong text-text',
              actions != null && 'pt-1',
              wrapActions && 'flex-[1_1_16rem]',
            )}
          >
            {title}
          </h3>
        ) : (
          <span />
        )}
        {actions ? (
          <div
            className={
              wrapActions
                ? 'flex min-h-7 max-w-full flex-wrap items-center gap-2'
                : 'flex min-h-7 shrink-0 items-center gap-2'
            }
          >
            {actions}
          </div>
        ) : null}
      </div>
    ) : null;

  return (
    <div
      className={cx(
        'rounded-panel',
        padded ? 'p-4' : 'overflow-hidden',
        mirage ? 'mirage-scoped' : tone ? TONE_FILLS[tone] : 'bg-surface-raised',
        className,
      )}
      // --pad lets a Divider inside cancel it to reach the edges; the card sets its
      // padding value here rather than each consumer duplicating it.
      style={
        {
          ...style,
          '--pad': padded ? '16px' : '0px',
          ...(mirage ? { '--mirage-image': mirage } : null),
        } as CSSProperties
      }
      {...rest}
    >
      {header}
      {children}
    </div>
  );
}
