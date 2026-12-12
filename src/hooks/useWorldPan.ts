import { useEffect, useRef } from "react";
import { useWorldStore } from "../state/useWorldStore";

const LINE_HEIGHT_PX = 16;
/** Fraction of the viewport one arrow-key press pans. */
const KEY_PAN_VIEWPORT_RATIO = 0.4;

type ScrollAxis = "x" | "y";

/** Converts a wheel delta to pixels regardless of the browser's delta mode. */
const toPixels = (delta: number, deltaMode: number): number => {
  if (deltaMode === WheelEvent.DOM_DELTA_LINE) return delta * LINE_HEIGHT_PX;
  if (deltaMode === WheelEvent.DOM_DELTA_PAGE) return delta * window.innerWidth;
  return delta;
};

/**
 * True when the gesture belongs to a scrollable element under the pointer,
 * such as a panel with overflow-y: auto. Any element that can scroll on the
 * gesture's axis owns it, even at its end, so momentum scrolling inside a
 * panel never spills into a camera pan.
 */
const isOwnedByScrollable = (
  target: EventTarget | null,
  axis: ScrollAxis,
): boolean => {
  let element = target instanceof Element ? target : null;

  while (element && element !== document.body) {
    const style = getComputedStyle(element);
    const overflow = axis === "y" ? style.overflowY : style.overflowX;
    const canScroll =
      axis === "y"
        ? element.scrollHeight > element.clientHeight
        : element.scrollWidth > element.clientWidth;

    if (canScroll && (overflow === "auto" || overflow === "scroll")) {
      return true;
    }
    element = element.parentElement;
  }

  return false;
};

const isTypingTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/**
 * Turns wheel, trackpad, and arrow-key input into horizontal world pans.
 * Vertical wheel motion pans too, so a plain mouse wheel moves sideways.
 * Input is ignored while the project lightbox is open.
 *
 * @param onPan Receives a signed pan distance in pixels (positive = right).
 *   Called outside React rendering; it should only write refs.
 */
export function useWorldPan(onPan: (deltaPx: number) => void): void {
  const onPanRef = useRef(onPan);

  useEffect(() => {
    onPanRef.current = onPan;
  }, [onPan]);

  useEffect(() => {
    const isBlocked = (): boolean => useWorldStore.getState().isLightboxOpen;

    const handleWheel = (event: WheelEvent) => {
      if (isBlocked() || event.ctrlKey) return; // ctrlKey = pinch zoom

      const deltaX = toPixels(event.deltaX, event.deltaMode);
      const deltaY = toPixels(event.deltaY, event.deltaMode);
      const axis: ScrollAxis = Math.abs(deltaX) > Math.abs(deltaY) ? "x" : "y";
      if (isOwnedByScrollable(event.target, axis)) return;

      // Also blocks the browser's swipe-to-go-back gesture
      event.preventDefault();
      onPanRef.current(axis === "x" ? deltaX : deltaY);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isBlocked() || isTypingTarget(event.target)) {
        return;
      }

      const step = window.innerWidth * KEY_PAN_VIEWPORT_RATIO;
      if (event.key === "ArrowRight") onPanRef.current(step);
      if (event.key === "ArrowLeft") onPanRef.current(-step);
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
