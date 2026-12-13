import { useCallback, useLayoutEffect, type RefObject } from "react";

/**
 * Receives a collider's screen-space rect, which the world canvas converts,
 * or null when the collider is gone and must be removed from the physics.
 */
export type ColliderBoundsHandler = (
  title: string,
  screenRect: DOMRect | null,
) => void;

/**
 * Reports an element's bounds as a physics collider on mount, when its size
 * changes, and when `layoutKey` or the handler changes (section moved or
 * viewport resized). Camera movement does not require re-measuring because
 * the handler converts against the world container. The collider is
 * removed when the element unmounts or its title changes, so no invisible
 * collider is left behind.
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

  // A layout cleanup, so on a handler change it runs before the re-measure
  // above re-adds the collider, never after it
  useLayoutEffect(
    () => () => onBoundsChange?.(title, null),
    [title, onBoundsChange],
  );

  return measure;
}
