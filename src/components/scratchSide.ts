/** Which side of the ball the launch scratch notes sit on. */
export type ScratchSide = "left" | "right";

/** Horizontal aim (px) needed to switch sides, so near-vertical aims don't flicker. */
const FLIP_THRESHOLD_PX = 12;
/** Screen room the notes need beside the ball before that side is usable. */
const NOTES_ROOM_PX = 340;

/**
 * Places the notes opposite the aim arrow so the arrow never crosses the
 * math. Near the screen edge the notes use whichever side has room.
 *
 * @param aimX Horizontal arrow offset in px (positive = aiming right).
 * @param current Side shown last frame; kept while the aim is near vertical.
 */
export function chooseScratchSide(
  aimX: number,
  ballCenterX: number,
  viewportWidth: number,
  current: ScratchSide,
): ScratchSide {
  let side = current;
  if (aimX > FLIP_THRESHOLD_PX) side = "left";
  else if (aimX < -FLIP_THRESHOLD_PX) side = "right";

  if (side === "left" && ballCenterX < NOTES_ROOM_PX) return "right";
  if (side === "right" && viewportWidth - ballCenterX < NOTES_ROOM_PX) {
    return "left";
  }
  return side;
}
