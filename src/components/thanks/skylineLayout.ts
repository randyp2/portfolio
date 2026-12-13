/**
 * Pixel skylines on a 240 x 40 grid (1 unit = 1 pixel-art pixel): Las Vegas,
 * where the run ends, and Chicago, where the next level starts. Each is
 * ordinary towers around a few recognizable landmarks, generated from a fixed
 * seed so it is identical on every visit.
 */
export const SKYLINE_WIDTH = 240;
export const SKYLINE_HEIGHT = 40;

export interface SkylineRect {
  x: number;
  y: number;
  width: number;
  height: number;
  kind:
    | "building"
    | "landmark"
    | "dark-landmark"
    | "pale-landmark"
    | "glass-landmark"
    | "brace"
    | "antenna"
    | "window"
    | "blinking-window"
    | "neon"
    | "beacon"
    | "beam";
  /** Staggers blinking windows so they never pulse in unison. */
  delayMs?: number;
}

type Random = () => number;
type Span = readonly [start: number, end: number];

/** Mulberry32: a tiny seeded PRNG, so a skyline never changes between visits. */
const createRandom = (seed: number): Random => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** A ground-standing rect: `height` units tall from the floor. */
const tower = (
  x: number,
  width: number,
  height: number,
  kind: SkylineRect["kind"],
): SkylineRect => ({ x, y: SKYLINE_HEIGHT - height, width, height, kind });

/** Lights a scattering of windows on a tower; a few of them blink. */
const addWindows = (
  rects: SkylineRect[],
  random: Random,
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

/** Fills the width with ordinary lit towers, leaving `gaps` for landmarks. */
const fillTowers = (random: Random, gaps: readonly Span[]): SkylineRect[] => {
  const rects: SkylineRect[] = [];
  const isInGap = (x: number, width: number) =>
    gaps.some(([start, end]) => x < end && x + width > start);

  for (let x = 0; x < SKYLINE_WIDTH; ) {
    const width = 6 + Math.floor(random() * 9);
    if (isInGap(x, width)) {
      x += 2;
      continue;
    }
    const height = 7 + Math.floor(random() * 15);
    rects.push(tower(x, width, height, "building"));
    addWindows(rects, random, x, width, height);
    if (random() < 0.3) {
      rects.push({ x: x + 1, y: SKYLINE_HEIGHT - height + 1, width: width - 2, height: 1, kind: "neon" });
    }
    x += width + (random() < 0.4 ? 1 : 0);
  }
  return rects;
};

// --- Las Vegas: a needle tower and a stepped pyramid with a light beam ---

const NEEDLE_X = 52;
const PYRAMID_X = 166;
const PYRAMID_WIDTH = 22;
/** How far the pyramid's beam rises above the skyline's top edge before it fades out. */
const BEAM_ABOVE_SKYLINE = 60;

const buildVegas = (): SkylineRect[] => {
  const random = createRandom(702);
  const rects = fillTowers(random, [
    [NEEDLE_X - 4, NEEDLE_X + 8],
    [PYRAMID_X - 1, PYRAMID_X + PYRAMID_WIDTH + 1],
  ]);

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

// --- Chicago: Marina City, Hancock, Aon, Willis, and Trump Tower ---

const MARINA_X = 22;
const HANCOCK_X = 62;
const AON_X = 102;
const WILLIS_X = 140;
const TRUMP_X = 188;

/** Marina City: twin "corncob" towers with scalloped balcony edges. */
const marinaCity = (x: number): SkylineRect[] => {
  const height = 20;
  const rects = [tower(x + 1, 4, height - 1, "pale-landmark")];
  // Balconies jut out on alternate floors; the top is rounded off
  for (let floor = 1; floor < height - 2; floor += 2) {
    rects.push(
      { x, y: SKYLINE_HEIGHT - floor - 1, width: 1, height: 1, kind: "pale-landmark" },
      { x: x + 5, y: SKYLINE_HEIGHT - floor - 1, width: 1, height: 1, kind: "pale-landmark" },
    );
  }
  rects.push({ x: x + 2, y: SKYLINE_HEIGHT - height, width: 2, height: 1, kind: "pale-landmark" });
  return rects;
};

/** John Hancock Center: a tapering black tower with X-bracing and twin antennas. */
const hancock = (x: number, random: Random): SkylineRect[] => {
  const rects: SkylineRect[] = [];
  const height = 33;
  const bands = 3;
  const bandHeight = height / bands;
  for (let band = 0; band < bands; band += 1) {
    const width = 12 - band * 2;
    const left = x + band;
    const top = SKYLINE_HEIGHT - (band + 1) * bandHeight;
    rects.push({ x: left, y: top, width, height: bandHeight, kind: "dark-landmark" });
    // One X brace per band, corner to corner
    for (let step = 0; step < bandHeight; step += 1) {
      const along = (step / (bandHeight - 1)) * (width - 1);
      rects.push(
        { x: left + along, y: top + step, width: 1, height: 1, kind: "brace" },
        { x: left + width - 1 - along, y: top + step, width: 1, height: 1, kind: "brace" },
      );
    }
  }
  rects.push(
    { x: x + 3, y: SKYLINE_HEIGHT - height - 7, width: 1, height: 7, kind: "antenna" },
    { x: x + 8, y: SKYLINE_HEIGHT - height - 7, width: 1, height: 7, kind: "antenna" },
    { x: x + 3, y: SKYLINE_HEIGHT - height - 8, width: 1, height: 1, kind: "beacon" },
    { x: x + 8, y: SKYLINE_HEIGHT - height - 8, width: 1, height: 1, kind: "beacon" },
  );
  addWindows(rects, random, x, 12, bandHeight);
  return rects;
};

/** Aon Center: a tall pale slab with fine vertical stripes. */
const aon = (x: number): SkylineRect[] => {
  const height = 33;
  const rects = [tower(x, 8, height, "pale-landmark")];
  for (let stripe = x + 1; stripe < x + 8; stripe += 2) {
    rects.push(tower(stripe, 1, height - 1, "brace"));
  }
  return rects;
};

/** Willis Tower: stepped black tubes, tallest in the middle, with twin antennas. */
const willis = (x: number, random: Random): SkylineRect[] => {
  const rects = [
    tower(x, 15, 24, "dark-landmark"),
    tower(x + 2, 11, 30, "dark-landmark"),
    tower(x + 5, 6, 37, "dark-landmark"),
    { x: x + 6, y: SKYLINE_HEIGHT - 37 - 7, width: 1, height: 7, kind: "antenna" as const },
    { x: x + 9, y: SKYLINE_HEIGHT - 37 - 7, width: 1, height: 7, kind: "antenna" as const },
    { x: x + 6, y: SKYLINE_HEIGHT - 37 - 8, width: 1, height: 1, kind: "beacon" as const },
    { x: x + 9, y: SKYLINE_HEIGHT - 37 - 8, width: 1, height: 1, kind: "beacon" as const },
  ];
  addWindows(rects, random, x, 15, 24);
  addWindows(rects, random, x + 5, 6, 37);
  return rects;
};

/** Trump Tower: stepped glass setbacks rising to a spire. */
const trump = (x: number): SkylineRect[] => [
  tower(x, 10, 28, "glass-landmark"),
  tower(x + 1, 8, 31, "glass-landmark"),
  tower(x + 2, 5, 34, "glass-landmark"),
  { x: x + 4, y: SKYLINE_HEIGHT - 34 - 6, width: 1, height: 6, kind: "antenna" },
];

const buildChicago = (): SkylineRect[] => {
  const random = createRandom(1871);
  const rects = fillTowers(random, [
    [MARINA_X - 1, MARINA_X + 16],
    [HANCOCK_X - 1, HANCOCK_X + 13],
    [AON_X - 1, AON_X + 9],
    [WILLIS_X - 1, WILLIS_X + 16],
    [TRUMP_X - 1, TRUMP_X + 11],
  ]);
  rects.push(
    ...marinaCity(MARINA_X),
    ...marinaCity(MARINA_X + 9),
    ...hancock(HANCOCK_X, random),
    ...aon(AON_X),
    ...willis(WILLIS_X, random),
    ...trump(TRUMP_X),
  );
  return rects;
};

export const VEGAS_SKYLINE: readonly SkylineRect[] = buildVegas();
export const CHICAGO_SKYLINE: readonly SkylineRect[] = buildChicago();
