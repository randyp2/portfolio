/** The current rows shown in the four numerical fields. */
export interface LaunchScratchValues {
  vx: number;
  vy: number;
  time: number;
  distance: number;
}

/** Returns the row nearest the top of the reel's visible slot. */
export function readReelValue(reel: HTMLElement): number {
  const row = reel.firstElementChild;
  const slot = reel.parentElement;
  if (!row || !slot) return 0;

  const rowHeight = row.getBoundingClientRect().height;
  const offset = slot.getBoundingClientRect().top - reel.getBoundingClientRect().top;
  const index = Math.min(reel.childElementCount - 1, Math.max(0, Math.round(offset / rowHeight)));
  return Number(reel.children.item(index)?.getAttribute("data-value") ?? 0);
}

/** Captures the visible numbers before the live notes detach from the ball. */
export function readLaunchScratchValues(ball: HTMLElement): LaunchScratchValues {
  const read = (field: keyof LaunchScratchValues): number => {
    const reel = ball.querySelector<HTMLElement>(`[data-scratch-field="${field}"]`);
    return reel ? readReelValue(reel) : 0;
  };

  return { vx: read("vx"), vy: read("vy"), time: read("time"), distance: read("distance") };
}
