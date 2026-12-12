import { useCallback, useLayoutEffect, type RefObject } from "react";

/** Receives a collider's screen-space rect; the world canvas converts it. */
export type ColliderBoundsHandler = (title: string, screenRect: DOMRect) => void;

/**
 * Reports an element's bounds as a physics collider on mount, when its size
 * changes, and when `layoutKey` or the handler changes (section moved or
 * viewport resized). Camera movement does not require re-measuring because
 * the handler converts against the world container.
 *
 * @returns A measure function for callers that know layout just settled,
 *   such as after an entrance animation.
 */
export function useColliderBounds(
  elementRef: RefObject<HTMLElement | null>,
  title: string,
  onBoundsChange: ColliderBoundsHandler | undefined,
  layoutKey: number,
): () => void {
  const measure = useCallback(() => {
    const element = elementRef.current;
    if (!element || !onBoundsChange) return;
    onBoundsChange(title, element.getBoundingClientRect());
  }, [elementRef, title, onBoundsChange]);

  useLayoutEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [elementRef, measure, layoutKey]);

  return measure;
}
