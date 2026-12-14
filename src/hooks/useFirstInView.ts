import { useEffect, useState, type RefObject } from "react";

/**
 * True from the first time `threshold` of the element is on screen, and
 * forever after. Never true while `isEnabled` is false.
 */
export function useFirstInView(
  elementRef: RefObject<HTMLElement | null>,
  isEnabled: boolean,
  threshold = 0.35,
): boolean {
  const [hasBeenInView, setHasBeenInView] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!isEnabled || hasBeenInView || !element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setHasBeenInView(true);
      },
      { threshold },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [elementRef, hasBeenInView, isEnabled, threshold]);

  return hasBeenInView;
}
