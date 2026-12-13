/**
 * A pixel Las Vegas skyline on a 240 x 40 grid (1 unit = 1 pixel-art pixel):
 * ordinary towers, a needle tower, and a stepped pyramid with a light beam.
 * Generated from a fixed seed so it is identical on every visit.
 */
export const SKYLINE_WIDTH = 240;
export const SKYLINE_HEIGHT = 40;

export interface SkylineRect {
  x: number;
  y: number;
  width: number;
  height: number;
  kind: "building" | "landmark" | "window" | "blinking-window" | "neon" | "beacon" | "beam";
  /** Staggers blinking windows so they never pulse in unison. */
  delayMs?: number;
}

/** Mulberry32: a tiny seeded PRNG, so the skyline never changes between visits. */
const createRandom = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const NEEDLE_X = 52;
const PYRAMID_X = 166;
const PYRAMID_WIDTH = 22;
/** How far the pyramid's beam rises above the skyline's top edge before it fades out. */
const BEAM_ABOVE_SKYLINE = 60;
/** Ordinary towers leave room for the landmarks. */
const LANDMARK_GAPS = [
  [NEEDLE_X - 4, NEEDLE_X + 8],
  [PYRAMID_X - 1, PYRAMID_X + PYRAMID_WIDTH + 1],
] as const;

const overlapsLandmark = (x: number, width: number) =>
  LANDMARK_GAPS.some(([start, end]) => x < end && x + width > start);

const addWindows = (
  rects: SkylineRect[],
  random: () => number,
  x: number,
  width: number,
  height: number,
) => {
  for (let wy = SKYLINE_HEIGHT - height + 2; wy < SKYLINE_HEIGHT - 1; wy += 2) {
    for (let wx = x + 1; wx < x + width - 1; wx += 2) {
      const roll = random();
      if (roll > 0.42) continue;
      rects.push({
        x: wx,
        y: wy,
        width: 1,
        height: 1,
        kind: roll < 0.05 ? "blinking-window" : "window",
        delayMs: Math.round(random() * 4000),
      });
    }
  }
};

const buildSkyline = (): SkylineRect[] => {
  const random = createRandom(702);
  const rects: SkylineRect[] = [];

  for (let x = 0; x < SKYLINE_WIDTH; ) {
    const width = 6 + Math.floor(random() * 9);
    if (overlapsLandmark(x, width)) {
      x += 2;
      continue;
    }
    const height = 7 + Math.floor(random() * 15);
    rects.push({ x, y: SKYLINE_HEIGHT - height, width, height, kind: "building" });
    addWindows(rects, random, x, width, height);
    if (random() < 0.3) {
      rects.push({ x: x + 1, y: SKYLINE_HEIGHT - height + 1, width: width - 2, height: 1, kind: "neon" });
    }
    x += width + (random() < 0.4 ? 1 : 0);
  }

  // Needle tower: shaft, observation pod, antenna, and a beacon on top
  rects.push(
    { x: NEEDLE_X + 1, y: 8, width: 2, height: 32, kind: "landmark" },
    { x: NEEDLE_X - 2, y: 6, width: 8, height: 3, kind: "landmark" },
    { x: NEEDLE_X - 1, y: 7, width: 6, height: 1, kind: "neon" },
    { x: NEEDLE_X + 1.5, y: 1, width: 1, height: 5, kind: "landmark" },
    { x: NEEDLE_X + 1.5, y: 0, width: 1, height: 1, kind: "beacon" },
  );

  // Stepped pyramid with a light beam straight up from its peak
  const steps = PYRAMID_WIDTH / 2;
  for (let step = 0; step < steps; step += 1) {
    rects.push({
      x: PYRAMID_X + step,
      y: SKYLINE_HEIGHT - 1 - step,
      width: PYRAMID_WIDTH - step * 2,
      height: 1,
      kind: "landmark",
    });
  }
  rects.push({
    x: PYRAMID_X + steps - 0.5,
    y: -BEAM_ABOVE_SKYLINE,
    width: 1,
    height: BEAM_ABOVE_SKYLINE + SKYLINE_HEIGHT - steps,
    kind: "beam",
  });

  return rects;
};

export const SKYLINE: readonly SkylineRect[] = buildSkyline();
