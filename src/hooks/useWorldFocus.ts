import { useWorldStore } from "../state/useWorldStore";
import { FADE_RADIUS } from "../typesConstants";

/**
 * Opacity is rounded to 1 / OPACITY_STEPS so a section only re-renders when
 * its visible fade actually changes, not on every store tick.
 */
const OPACITY_STEPS = 50;

/**
 * Fades from 1 inside [leftEdge, rightEdge] to 0 at FADE_RADIUS outside it.
 * The left check wins when the edges cross, matching the original section math.
 */
export const getRangeFadeOpacity = (
  focusX: number,
  leftEdge: number,
  rightEdge: number,
): number => {
  if (focusX < leftEdge) {
    return Math.max(0, 1 - (leftEdge - focusX) / FADE_RADIUS);
  }
  if (focusX > rightEdge) {
    return Math.max(0, 1 - (focusX - rightEdge) / FADE_RADIUS);
  }
  return 1;
};

/**
 * Subscribes to a value derived from the world focus (see WorldState.focusX).
 * The selector must return a primitive so unchanged results skip re-rendering.
 */
export function useWorldFocus<T extends number | boolean>(
  select: (focusX: number) => T,
): T {
  return useWorldStore((state) => select(state.focusX));
}

/** Quantized fade opacity for a section spanning [leftEdge, rightEdge]. */
export function useRangeOpacity(leftEdge: number, rightEdge: number): number {
  return useWorldFocus(
    (focusX) =>
      Math.round(
        getRangeFadeOpacity(focusX, leftEdge, rightEdge) * OPACITY_STEPS,
      ) / OPACITY_STEPS,
  );
}
