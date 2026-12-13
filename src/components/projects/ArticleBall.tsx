import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { SimplePhysics, type ColliderRect } from "../../physics/SimplePhysics";
import { BALL_RADIUS } from "../../typesConstants";
import Ball from "../Ball";
import { createBallAimStore } from "../ballAimStore";

/** Gap between the screen bottom and the floor the ball rests on. */
const FLOOR_INSET_PX = 16;
/** The ball drops in this far from the right edge, clear of the reading column. */
const SPAWN_INSET_PX = 140;
/** SimplePhysics places its right wall this far past `worldWidth`. */
const ENGINE_RIGHT_WALL_OFFSET = 400;
const COLLIDER_REMEASURE_MS = 250;
const STORE_SYNC_MS = 50;
const HIT_FLASH_MS = 650;
const COLLIDER_SELECTOR = "[data-article-collider]";

/** A collider measured in scroll-content coordinates (independent of scroll). */
interface MeasuredCollider {
  id: string;
  element: HTMLElement;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Maps the engine onto the screen: physics x = screen x - width / 2, because
 * the engine's left wall sits at -viewportCenterX. Physics y = screen y.
 * The engine's walls then match the screen edges, so the ball always stays
 * on screen.
 */
const fitPhysicsToScreen = (
  physics: SimplePhysics,
  width: number,
  height: number,
): void => {
  const halfWidth = width / 2;
  physics.viewportCenterX = halfWidth;
  physics.worldWidth = halfWidth - ENGINE_RIGHT_WALL_OFFSET;
  physics.worldHeight = height - FLOOR_INSET_PX;
};

interface ArticleBallProps {
  scrollRef: RefObject<HTMLDivElement | null>;
  /** Changes when the article shows another project, so colliders re-measure. */
  contentKey: string;
}

/**
 * A second, screen-space ball for the project article. It drops in from the
 * top and bounces off the article's media, headings, and buttons as they
 * scroll past. It is bounded by the screen edges and never changes projects.
 */
const ArticleBall: React.FC<ArticleBallProps> = ({
  scrollRef,
  contentKey,
}) => {
  const ballRef = useRef<HTMLDivElement>(null);
  const collidersRef = useRef<readonly MeasuredCollider[]>([]);
  const [aimStore] = useState(() =>
    createBallAimStore(window.innerHeight - FLOOR_INSET_PX - BALL_RADIUS),
  );
  const [physics] = useState(() => {
    const engine = new SimplePhysics(0, 0, BALL_RADIUS, 0, 0, 0);
    fitPhysicsToScreen(engine, window.innerWidth, window.innerHeight);
    engine.setPosition(
      window.innerWidth - SPAWN_INSET_PX - window.innerWidth / 2,
      BALL_RADIUS,
    );
    return engine;
  });

  const measureColliders = useCallback(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const { scrollTop } = scroller;
    collidersRef.current = Array.from(
      scroller.querySelectorAll<HTMLElement>(COLLIDER_SELECTOR),
      (element, index): MeasuredCollider => {
        const rect = element.getBoundingClientRect();
        return {
          id: `article-collider-${index}`,
          element,
          left: rect.left,
          right: rect.right,
          top: rect.top + scrollTop,
          bottom: rect.bottom + scrollTop,
        };
      },
    );
  }, [scrollRef]);

  // Place the ball before first paint so it never flashes at the corner
  useLayoutEffect(() => {
    const { x, y } = physics.body;
    ballRef.current?.style.setProperty(
      "transform",
      `translate3d(${x + window.innerWidth / 2 - BALL_RADIUS}px, ${y - BALL_RADIUS}px, 0)`,
    );
  }, [physics]);

  // Re-measure on project change, then periodically: media loads, fonts, and
  // the hero's open animation all move content without a resize event.
  useLayoutEffect(() => {
    measureColliders();
  }, [contentKey, measureColliders]);

  useEffect(() => {
    const interval = window.setInterval(measureColliders, COLLIDER_REMEASURE_MS);
    return () => window.clearInterval(interval);
  }, [measureColliders]);

  // A hit flashes the element's hover state (e.g. a link's fill sweep)
  useEffect(() => {
    const timers = new Map<HTMLElement, number>();
    physics.onColliderCollision = (id) => {
      const element = collidersRef.current.find((collider) => collider.id === id)?.element;
      if (!element) return;
      element.classList.add("is-ball-hit");
      window.clearTimeout(timers.get(element));
      timers.set(
        element,
        window.setTimeout(() => element.classList.remove("is-ball-hit"), HIT_FLASH_MS),
      );
    };
    return () => {
      physics.onColliderCollision = undefined;
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [physics]);

  useEffect(() => {
    const handleResize = () =>
      fitPhysicsToScreen(physics, window.innerWidth, window.innerHeight);
    window.addEventListener("resize", handleResize);

    let frame = 0;
    let lastTime = performance.now();
    let lastStoreSync = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const width = window.innerWidth;
      const height = window.innerHeight;
      const halfWidth = width / 2;
      const scrollTop = scrollRef.current?.scrollTop ?? 0;

      physics.setColliders(
        collidersRef.current.flatMap((collider): ColliderRect[] => {
          const top = collider.top - scrollTop;
          const bottom = collider.bottom - scrollTop;
          if (bottom < 0 || top > height) return [];
          return [{
            id: collider.id,
            leftX: collider.left - halfWidth,
            rightX: collider.right - halfWidth,
            topY: top,
            bottomY: bottom,
          }];
        }),
      );

      physics.update(dt);
      const { body } = physics;

      if (ballRef.current) {
        ballRef.current.style.transform = `translate3d(${body.x + halfWidth - BALL_RADIUS}px, ${body.y - BALL_RADIUS}px, 0)`;
      }

      if (now - lastStoreSync > STORE_SYNC_MS && aimStore.getState().ballY !== body.y) {
        lastStoreSync = now;
        aimStore.setState({ ballY: body.y });
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", handleResize);
    };
  }, [aimStore, physics, scrollRef]);

  const handleLaunch = useCallback(
    (vx: number, vy: number) => physics.setVelocity(vx, vy),
    [physics],
  );

  return (
    <div className="article-ball-layer">
      <Ball
        physics={physics}
        aimStore={aimStore}
        onLaunch={handleLaunch}
        ballRef={ballRef}
      />
    </div>
  );
};

export default ArticleBall;
