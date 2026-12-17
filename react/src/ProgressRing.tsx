import type { ReactNode } from 'react';
import { cx } from './cx.js';
import type { ProgressTone } from './Progress.js';

export interface ProgressRingProps {
  value: number;
  size?: number;
  label?: ReactNode;
  tone?: ProgressTone;
  'aria-label'?: string;
  className?: string;
}

const STROKES: Record<ProgressTone, string> = {
  accent: 'stroke-accent',
  success: 'stroke-success',
  warn: 'stroke-warn',
  danger: 'stroke-danger',
};

const STROKE_WIDTH = 3;

export function ProgressRing({
  value,
  size = 20,
  label,
  tone,
  'aria-label': ariaLabel,
  className,
}: ProgressRingProps) {
  const pct = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
  const resolved: ProgressTone = tone ?? (pct >= 90 ? 'danger' : pct >= 70 ? 'warn' : 'accent');
  const radius = (size - STROKE_WIDTH) / 2;
  const circumference = 2 * Math.PI * radius;
  const centre = size / 2;
  return (
    <span
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={ariaLabel}
      className={cx('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          strokeWidth={STROKE_WIDTH}
          className="stroke-border"
        />
        <circle
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          strokeWidth={STROKE_WIDTH}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct / 100)}
          className={cx(
            'transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none',
            STROKES[resolved],
          )}
        />
      </svg>
      {label ? (
        <span className="absolute inset-0 flex items-center justify-center text-caption-small tabular-nums text-text-dim">
          {label}
        </span>
      ) : null}
    </span>
  );
}
