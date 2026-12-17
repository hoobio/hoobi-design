export const SWIPE_LOCK_PX = 10;

const SWIPE_BLOCKERS = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]';

export function blocksSwipe(target: EventTarget | null): boolean {
  for (let el = target instanceof Element ? target : null; el; el = el.parentElement) {
    if (el.matches(SWIPE_BLOCKERS)) return true;
    if (el.scrollWidth > el.clientWidth) {
      const overflowX = getComputedStyle(el).overflowX;
      if (overflowX === 'auto' || overflowX === 'scroll') return true;
    }
  }
  return false;
}
export const SWIPE_OPEN_RATIO = 0.4;
export const SWIPE_FLICK_PX_PER_MS = 0.5;

export function lockAxis(dx: number, dy: number): 'x' | 'y' | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_LOCK_PX) return null;
  return Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
}

export function swipeProgress(opening: boolean, dx: number, width: number): number {
  const progress = (opening ? dx : width + dx) / width;
  return Math.min(1, Math.max(0, progress));
}

export function settlesOpen(opening: boolean, progress: number, velocity: number): boolean {
  if (Math.abs(velocity) >= SWIPE_FLICK_PX_PER_MS) return velocity > 0;
  return opening ? progress >= SWIPE_OPEN_RATIO : progress > 1 - SWIPE_OPEN_RATIO;
}
