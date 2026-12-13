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

/**
 * Rotates the sprite as if the ball rolled `x` pixels (angle = distance /
 * radius). Called every frame by whatever moves the ball; it writes a CSS
 * variable, so it never re-renders React.
 */
export function applyBallSpin(ball: HTMLElement, x: number, radius: number): void {
  const degrees = ((x / radius) * 180) / Math.PI;
  const snapped = Math.round(degrees / SPIN_STEP_DEG) * SPIN_STEP_DEG;
  ball.style.setProperty("--ball-spin", `${snapped % 360}deg`);
}
