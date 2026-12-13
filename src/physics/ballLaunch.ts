import { MAX_LAUNCH_SPEED, type BallCoordinates } from "../typesConstants";

/** Converts each pixel of pull into launch speed in pixels per second. */
export const BALL_DRAG_GAIN = 12;

/** The current pull, reversed to point in the launch direction. */
export interface BallLaunch {
  offset: BallCoordinates;
  speed: number;
  vx: number;
  vy: number;
}

/** Calculates the capped launch velocity shared by the preview and the release. */
export function calculateBallLaunch(offset: BallCoordinates): BallLaunch {
  const speed = Math.min(Math.hypot(offset.x, offset.y) * BALL_DRAG_GAIN, MAX_LAUNCH_SPEED);
  const angle = Math.atan2(offset.y, offset.x);

  return { offset, speed, vx: speed * Math.cos(angle), vy: speed * Math.sin(angle) };
}

/** Estimates the first floor intercept in screen coordinates at constant gravity. */
export function estimateFloorIntercept(
  { vx, vy }: BallLaunch,
  height: number,
  gravity: number,
): { time: number; distance: number } | null {
  const time = gravity > 0
    ? (-vy + Math.sqrt(vy * vy + 2 * gravity * height)) / gravity
    : vy > 0 ? height / vy : null;

  return time === null ? null : { time, distance: Math.abs(vx * time) };
}
