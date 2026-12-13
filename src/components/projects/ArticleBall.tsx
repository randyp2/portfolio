import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { SimplePhysics } from "../../physics/SimplePhysics";
import { BALL_RADIUS } from "../../typesConstants";
import Ball from "../Ball";
import { applyBallSpin } from "../ballSprite";
import { createBallAimStore } from "../ballAimStore";

/** Gap between the bottom of the page and the floor the ball rests on. */
const FLOOR_INSET_PX = 16;
/** SimplePhysics places its right wall this far past `worldWidth`. */
const ENGINE_RIGHT_WALL_OFFSET = 400;
/** The ball starts sitting on this element so it is visible when the article opens. */
const SPAWN_ANCHOR_SELECTOR = ".project-article-links a:last-child";
const SPAWN_FALLBACK_SELECTOR = "#project-article-title";
/** Inset from the anchor's right edge where the ball sits. */
const SPAWN_ANCHOR_INSET_PX = 28;
const COLLIDER_REMEASURE_MS = 250;
const STORE_SYNC_MS = 50;
const HIT_FLASH_MS = 650;
const COLLIDER_SELECTOR = "[data-article-collider]";

/** An element's box in page coordinates: relative to the top of the scrolled content. */
interface PageRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface MeasuredCollider extends PageRect {
  id: string;
  element: HTMLElement;
}

const toPageRect = (element: HTMLElement, scroller: HTMLElement): PageRect => {
  const rect = element.getBoundingClientRect();
  const origin = scroller.getBoundingClientRect();
  return {
    left: rect.left - origin.left,
    right: rect.right - origin.left,
    top: rect.top - origin.top + scroller.scrollTop,
    bottom: rect.bottom - origin.top + scroller.scrollTop,
  };
};

/**
 * Maps the engine onto the page: physics x = page x - width / 2, because the
 * engine's left wall sits at -viewportCenterX; physics y = page y. The walls
 * are the page's sides and the floor is the bottom of the whole article.
 */
const fitPhysicsToPage = (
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
  /** Changes when the article shows another project; the ball respawns. */
  contentKey: string;
}

/**
 * A second ball that lives on the project article page. It scrolls with the
 * content, bounces off the article's media, headings, and buttons, and a
 * free fall carries it to the bottom of the page. It stays within the page's
 * sides and never changes projects.
 *
 * Must render as a direct child of the article's scroll container, which
 * must be `position: relative`. The container is found through this
 * component's own layer element: on first mount a parent's ref is attached
 * only after its children's layout effects run, so a passed-in ref would
 * still be null when the ball spawns.
 */
const ArticleBall: React.FC<ArticleBallProps> = ({ contentKey }) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const collidersRef = useRef<readonly MeasuredCollider[]>([]);
  const [aimStore] = useState(() => createBallAimStore(BALL_RADIUS));
  const [physics] = useState(() => new SimplePhysics(0, 0, BALL_RADIUS, 0, 0, 0));

  const placeBall = useCallback(() => {
    const ball = ballRef.current;
    if (!ball) return;
    const { x, y } = physics.body;
    ball.style.setProperty(
      "transform",
      `translate3d(${x + physics.viewportCenterX - BALL_RADIUS}px, ${y - BALL_RADIUS}px, 0)`,
    );
    applyBallSpin(ball, x, BALL_RADIUS);
  }, [physics]);

  /**
   * Re-reads colliders and page bounds. Content shifts without resize events
   * (media loading, fonts, the hero's open animation), so this also runs on
   * an interval.
   */
  const getScroller = useCallback(
    (): HTMLElement | null => layerRef.current?.parentElement ?? null,
    [],
  );

  const measurePage = useCallback(() => {
    const scroller = getScroller();
    if (!scroller) return;

    fitPhysicsToPage(physics, scroller.clientWidth, scroller.scrollHeight);
    const halfWidth = physics.viewportCenterX;
    const colliders = Array.from(
      scroller.querySelectorAll<HTMLElement>(COLLIDER_SELECTOR),
      (element, index): MeasuredCollider => ({
        id: `article-collider-${index}`,
        element,
        ...toPageRect(element, scroller),
      }),
    );
    collidersRef.current = colliders;
    physics.setColliders(
      colliders.map((collider) => ({
        id: collider.id,
        leftX: collider.left - halfWidth,
        rightX: collider.right - halfWidth,
        topY: collider.top,
        bottomY: collider.bottom,
      })),
    );

    // A sleeping ball skips integration, so wake it if the floor moved
    const floorY = physics.worldHeight - BALL_RADIUS;
    if (physics.ballSleeping && Math.abs(physics.body.y - floorY) > 1) {
      physics.setPosition(physics.body.x, Math.min(physics.body.y, floorY));
    }
  }, [getScroller, physics]);

  // Each project starts with the ball sitting on its last link button
  useLayoutEffect(() => {
    measurePage();
    const scroller = getScroller();
    if (!scroller) return;

    const anchor =
      scroller.querySelector<HTMLElement>(SPAWN_ANCHOR_SELECTOR) ??
      scroller.querySelector<HTMLElement>(SPAWN_FALLBACK_SELECTOR);
    const spawn = anchor
      ? toPageRect(anchor, scroller)
      : { right: scroller.clientWidth, top: 0, left: 0, bottom: 0 };
    physics.setPosition(
      spawn.right - SPAWN_ANCHOR_INSET_PX - physics.viewportCenterX,
      Math.max(BALL_RADIUS, spawn.top - BALL_RADIUS - 2),
    );
    placeBall();
  }, [contentKey, getScroller, measurePage, physics, placeBall]);

  useEffect(() => {
    const interval = window.setInterval(measurePage, COLLIDER_REMEASURE_MS);
    window.addEventListener("resize", measurePage);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("resize", measurePage);
    };
  }, [measurePage]);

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
    let frame = 0;
    let lastTime = performance.now();
    let lastStoreSync = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      physics.update(dt);
      placeBall();

      const { y } = physics.body;
      if (now - lastStoreSync > STORE_SYNC_MS && aimStore.getState().ballY !== y) {
        lastStoreSync = now;
        aimStore.setState({ ballY: y });
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [aimStore, physics, placeBall]);

  const handleLaunch = useCallback(
    (vx: number, vy: number) => physics.setVelocity(vx, vy),
    [physics],
  );

  return (
    <div ref={layerRef} className="article-ball-layer">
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
