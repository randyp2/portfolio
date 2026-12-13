/**
 * What this visitor did on their run through the world, shown by the finale.
 *
 * Plain mutable state rather than a store: it is written from hot paths (the
 * physics loop adds distance every frame) and read once when the finale
 * shows, so it never re-renders anything. Shots also notify listeners, which
 * the finale uses to set off fireworks.
 */

/** A per-frame jump larger than this is a teleport (a navbar jump), not travel. */
const MAX_FRAME_TRAVEL_PX = 200;

interface RunState {
  shots: number;
  baskets: number;
  distancePx: number;
  levelsReached: Set<number>;
  startedAt: number;
}

export interface RunSnapshot {
  shots: number;
  baskets: number;
  distancePx: number;
  levelsReached: number;
  playedMs: number;
}

const createRun = (): RunState => ({
  shots: 0,
  baskets: 0,
  distancePx: 0,
  levelsReached: new Set(),
  startedAt: performance.now(),
});

let run = createRun();
const shotListeners = new Set<() => void>();

export function recordShot(): void {
  run.shots += 1;
  shotListeners.forEach((listener) => listener());
}

export function recordBasket(): void {
  run.baskets += 1;
}

/** Adds one frame of ball travel; teleports are ignored. */
export function recordBallTravel(px: number): void {
  if (px > 0 && px < MAX_FRAME_TRAVEL_PX) run.distancePx += px;
}

/** Marks an experience level (1-based) as reached. */
export function recordLevel(level: number): void {
  run.levelsReached.add(level);
}

export function getRunSnapshot(): RunSnapshot {
  return {
    shots: run.shots,
    baskets: run.baskets,
    distancePx: run.distancePx,
    levelsReached: run.levelsReached.size,
    playedMs: performance.now() - run.startedAt,
  };
}

/** Starts a fresh run, e.g. on "play again". */
export function resetRun(): void {
  run = createRun();
}

/** Calls `listener` on every shot; returns an unsubscribe function. */
export function onShot(listener: () => void): () => void {
  shotListeners.add(listener);
  return () => {
    shotListeners.delete(listener);
  };
}
