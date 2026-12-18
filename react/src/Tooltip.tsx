import { useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx.js';
import { tipAnchor } from './tip.js';

export interface TooltipProps extends HTMLAttributes<HTMLSpanElement> {
  text: string;
  children: ReactNode;
}

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/**
 * Shows `text` on hover and keyboard focus, in the top layer over any clipping ancestor or open
 * flyout. Over a focusable child the tip follows the child's focus; otherwise tabIndex makes the
 * anchor reachable so keyboard users get the tip too.
 */
export function Tooltip({ text, children, className, ...rest }: TooltipProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [inner, setInner] = useState(false);
  useLayoutEffect(() => {
    setInner(!!ref.current?.querySelector(FOCUSABLE));
  });
  return (
    <span
      ref={ref}
      {...tipAnchor(text, 'above', !inner)}
      {...(inner && { tabIndex: undefined })}
      className={cx('inline-flex gap-1', className)}
      {...rest}
    >
      {children}
    </span>
  );
}
