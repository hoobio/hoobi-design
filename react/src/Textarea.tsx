import { useId, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { cx } from './cx.js';
import { FieldLabel } from './FieldLabel.js';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode;
  /** What this field means, on an (i) beside the label. Shown on hover and keyboard focus. */
  info?: string;
  /** Validation failure, the thing that belongs under the control. */
  error?: ReactNode;
  /** Right-aligned in the label row: a badge, a readout, a small action. */
  aside?: ReactNode;
  /** The label is read to screen readers but not drawn: for a control inside a SettingRow, where the row shows the words. */
  hideLabel?: boolean;
}

export function Textarea({
  label,
  info,
  error,
  aside,
  hideLabel = false,
  className,
  id,
  rows = 1,
  ...rest
}: TextareaProps) {
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  const infoId = `${inputId}-info`;
  return (
    <div className={cx('flex min-w-0 flex-col gap-1', className)}>
      {label || aside ? (
        <FieldLabel
          htmlFor={inputId}
          info={info}
          infoId={infoId}
          aside={aside}
          className={hideLabel ? 'sr-only' : undefined}
        >
          {label}
        </FieldLabel>
      ) : null}
      <textarea
        id={inputId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={info ? infoId : undefined}
        className={cx(
          'field-sizing-content max-h-40 min-h-8 w-full min-w-0 resize-none rounded-control px-2.5 py-[5px] text-body text-text placeholder:text-text-mute',
          error ? 'bg-danger/15' : 'bg-chip',
        )}
        {...rest}
      />
      {error ? <p className="text-caption text-danger">{error}</p> : null}
    </div>
  );
}
