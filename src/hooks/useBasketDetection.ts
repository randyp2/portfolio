import { useEffect, useRef, type RefObject } from "react";
import {
  HOOP_BACKBOARD_COLLIDER,
  HOOP_LIP_COLLIDER,
} from "../components/contact/hoopIds";
import { useWorldStore } from "../state/useWorldStore";

/** A basket with no rim or backboard touch this recently is a swish. */
const SWISH_WINDOW_MS = 900;
const HOOP_COLLIDERS: ReadonlySet<string> = new Set([
  HOOP_BACKBOARD_COLLIDER,
  HOOP_LIP_COLLIDER,
]);

/** Which ball to watch, and how to hear about it touching a collider. */
export interface BasketBallSource {
  ballSelector: string;
  /** Calls the listener with each collider id the ball touches; returns the unsubscribe. */
  subscribeToHits: (listener: (colliderId: string) => void) => () => void;
}

/** The desktop world's ball; the project article's ball lives in its own layer. */
const WORLD_BALL_SOURCE: BasketBallSource = {
  ballSelector: ".portfolio-ball:not(.article-ball-layer .portfolio-ball)",
  subscribeToHits: (listener) =>
    useWorldStore.subscribe((state, previous) => {
      const hit = state.lastColliderHit;
      if (hit && hit !== previous.lastColliderHit) listener(hit.title);
    }),
};

/**
 * Calls `onBasket` when the ball's center falls down through the top
 * edge of `openingRef`. Reads screen positions each frame, and only while
 * `isActive`, so it costs nothing elsewhere. Watches the desktop world's
 * ball unless another `source` is given.
 */
export function useBasketDetection(
  openingRef: RefObject<HTMLElement | null>,
  isActive: boolean,
  onBasket: (isSwish: boolean) => void,
  source: BasketBallSource = WORLD_BALL_SOURCE,
): void {
  const onBasketRef = useRef(onBasket);
  const lastHoopTouchRef = useRef(-Infinity);

  useEffect(() => {
    onBasketRef.current = onBasket;
  }, [onBasket]);

  useEffect(
    () =>
      source.subscribeToHits((colliderId) => {
        if (HOOP_COLLIDERS.has(colliderId)) lastHoopTouchRef.current = performance.now();
      }),
    [source],
  );

  useEffect(() => {
    if (!isActive) return;
    const ball = document.querySelector<HTMLElement>(source.ballSelector);
    if (!ball) return;

    let frame = 0;
    let previous: { x: number; y: number } | null = null;

    const tick = () => {
      const opening = openingRef.current?.getBoundingClientRect();
      const rect = ball.getBoundingClientRect();
      const current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };

      if (opening && previous && previous.y < opening.top && current.y >= opening.top) {
        // Where the center crossed the rim line, between the two frames
        const t = (opening.top - previous.y) / (current.y - previous.y);
        const crossX = previous.x + (current.x - previous.x) * t;
        if (crossX >= opening.left && crossX <= opening.right) {
          const isSwish =
            performance.now() - lastHoopTouchRef.current > SWISH_WINDOW_MS;
          onBasketRef.current(isSwish);
        }
      }

      previous = current;
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isActive, openingRef, source]);
}
