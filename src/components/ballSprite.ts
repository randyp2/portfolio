/**
 * The ball's pixel-basketball sprite and its rolling spin.
 *
 * Sprite legend: O leather, D seam, H highlight, "." empty.
 */
export const BALL_SPRITE_SIZE = 12;

export const BALL_SPRITE: readonly string[] = [
  "....OODO....",
  "..ODOODOOD..",
  ".ODOHHDOOOD.",
  ".ODOHODOOOD.",
  "OOODOODOODOO",
  "OOODOODOODOO",
  "DDDDDDDDDDDD",
  "OOODOODOODOO",
  ".OODOODOODO.",
  ".ODOOODOOOD.",
  "..DOOODOOO..",
  "....OODO....",
];

/** The spin snaps to these steps, so the sprite turns in chunky pixel-art clicks. */
const SPIN_STEP_DEG = 22.5;

/** The angle each ball's sprite was last turned to, so unchanged frames write nothing. */
const lastSpinDegrees = new WeakMap<HTMLElement, number>();

/**
 * Rotates the sprite as if the ball rolled `x` pixels (angle = distance /
 * radius). Called every frame by whatever moves the ball, so it writes the
 * sprite's own transform, and only when the snapped angle changes: a
 * transform does not restyle the sprite's ~100 pixel rects, where an
 * inherited CSS variable would restyle every one of them.
 */
export function applyBallSpin(ball: HTMLElement, x: number, radius: number): void {
  const degrees = ((x / radius) * 180) / Math.PI;
  const spin = (Math.round(degrees / SPIN_STEP_DEG) * SPIN_STEP_DEG) % 360;
  if (lastSpinDegrees.get(ball) === spin) return;
  lastSpinDegrees.set(ball, spin);
  ball
    .querySelector<SVGSVGElement>(".portfolio-ball-skin")
    ?.style.setProperty("transform", `rotate(${spin}deg)`);
}
