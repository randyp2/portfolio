import React, { useCallback, useEffect, useRef, useState } from "react";
import { circleIntersectsRect } from "../../physics/circleRectCollision";
import { SimplePhysics, type ColliderRect } from "../../physics/SimplePhysics";
import { recordBallTravel, recordShot } from "../../state/runStats";
import { BALL_RADIUS, GRAVITY_Y } from "../../typesConstants";
import Ball from "../Ball";
import { createBallAimStore } from "../ballAimStore";
import { applyBallSpin } from "../ballSprite";
import {
  emitMobileBallHit,
  MOBILE_COLLIDER_ATTRIBUTE,
  MOBILE_COLLIDER_SENSOR_ATTRIBUTE,
  MOBILE_COLLIDER_TEXT_ATTRIBUTE,
  MOBILE_DOCK_HEIGHT_PX,
} from "./mobileBallShared";

/** SimplePhysics places its right wall this far past `worldWidth`. */
const ENGINE_RIGHT_WALL_OFFSET = 400;
const COLLIDER_REMEASURE_MS = 250;
const STORE_SYNC_MS = 50;
const HIT_FLASH_MS = 650;
/** Where the ball first rests, from the screen's left edge. */
const SPAWN_LEFT_PX = 56;
/** The highest shot peaks this far below the top of the screen, so it never leaves view for long. */
const SHOT_CEILING_PX = 90;
/** A ball this slow and out of view for this long has come to rest somewhere unseen. */
const LOST_SPEED = 120;
const LOST_MS = 400;

interface PageCollider extends ColliderRect {
  element: HTMLElement;
  /** Reports hits without blocking the ball; never handed to the engine. */
  isSensor: boolean;
}

/** Physics x = page x - width / 2, because the engine's left wall sits at -viewportCenterX. */
const fitPhysicsToPage = (physics: SimplePhysics, width: number): void => {
  const halfWidth = width / 2;
  physics.viewportCenterX = halfWidth;
  physics.worldWidth = halfWidth - ENGINE_RIGHT_WALL_OFFSET;
};

/** Where the page is scrolled and how tall the screen is, as of the last scroll or resize. */
interface ViewportState {
  scrollY: number;
  height: number;
}

const readViewport = (): ViewportState => ({
  scrollY: window.scrollY,
  height: window.innerHeight,
});

/** The floor in page coordinates: the top edge of the dock, wherever the page is scrolled. */
const getFloorY = ({ scrollY, height }: ViewportState): number =>
  scrollY + height - MOBILE_DOCK_HEIGHT_PX;

/** Rects whose tops are this close sit on the same rendered line. */
const LINE_TOLERANCE_PX = 4;

/**
 * One rect per rendered line of an element's text, so wrapped text collides
 * where its words are rather than across its full-width block box.
 */
const getTextLineRects = (element: HTMLElement): DOMRect[] => {
  const range = document.createRange();
  range.selectNodeContents(element);
  const lines: DOMRect[] = [];
  for (const rect of Array.from(range.getClientRects())) {
    if (rect.width === 0 || rect.height === 0) continue;
    const line = lines.find((other) => Math.abs(other.top - rect.top) <= LINE_TOLERANCE_PX);
    if (!line) {
      lines.push(DOMRect.fromRect(rect));
      continue;
    }
    const left = Math.min(line.left, rect.left);
    const top = Math.min(line.top, rect.top);
    const right = Math.max(line.right, rect.right);
    const bottom = Math.max(line.bottom, rect.bottom);
    line.x = left;
    line.y = top;
    line.width = right - left;
    line.height = bottom - top;
  }
  return lines;
};

/** Caps a launch so even the hardest shot peaks on screen. */
const capLaunch = (vx: number, vy: number): [number, number] => {
  const rise = Math.max(0, window.innerHeight - MOBILE_DOCK_HEIGHT_PX - SHOT_CEILING_PX);
  const maxSpeed = Math.sqrt(2 * GRAVITY_Y * rise);
  const speed = Math.hypot(vx, vy);
  if (speed <= maxSpeed) return [vx, vy];
  const scale = maxSpeed / speed;
  return [vx * scale, vy * scale];
};

/**
 * The phone version of the world ball. The page scrolls normally and the ball
 * rides a dock at the bottom of the screen, so it is always under the thumb.
 * Dragging from the ball aims it (the ball blocks touch scrolling, nothing
 * else does), and a release flies it into the page, where it bounces off any
 * element marked with `data-collider-id`.
 *
 * Physics runs in page coordinates, so colliders never move while scrolling;
 * only the floor does. While docked, the ball skips physics entirely and
 * content scrolls freely beneath it. A ball that comes to rest out of view
 * returns to the dock.
 *
 * Must render inside the element whose descendants hold the colliders.
 */
const MobileBall: React.FC = () => {
  const layerRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const collidersRef = useRef<readonly PageCollider[]>([]);
  /** Colliders the ball was inside at launch; ignored until it leaves them. */
  const ignoredRef = useRef<ReadonlySet<string>>(new Set());
  const isDockedRef = useRef(true);
  const lostSinceRef = useRef<number | null>(null);
  /**
   * Cached from scroll and resize events. Reading `window.scrollY` in the
   * frame loop, right after the last frame's style writes, forces a full
   * layout every frame; scroll events land before each frame's callbacks.
   */
  const viewportRef = useRef<ViewportState>(readViewport());
  const hitRef = useRef<((colliderId: string) => void) | undefined>(undefined);
  /** Sensors the ball overlapped last frame, so each pass reports one hit. */
  const touchedSensorsRef = useRef<ReadonlySet<string>>(new Set());
  const [aimStore] = useState(() => createBallAimStore(BALL_RADIUS));
  const [physics] = useState(() => new SimplePhysics(0, 0, BALL_RADIUS, 0, 0, 0));

  const syncColliders = useCallback(() => {
    const ignored = ignoredRef.current;
    physics.setColliders(
      isDockedRef.current
        ? []
        : collidersRef.current.filter(
            (collider) => !collider.isSensor && !ignored.has(collider.id),
          ),
    );
  }, [physics]);

  /** Re-reads every collider's page rect; content shifts without resize events. */
  const measure = useCallback(() => {
    const root = layerRef.current?.parentElement;
    if (!root) return;

    fitPhysicsToPage(physics, document.documentElement.clientWidth);
    const halfWidth = physics.viewportCenterX;
    // A text collider contributes one rect per line, all sharing its id
    collidersRef.current = Array.from(
      root.querySelectorAll<HTMLElement>(`[${MOBILE_COLLIDER_ATTRIBUTE}]`),
    ).flatMap((element) => {
      const id = element.getAttribute(MOBILE_COLLIDER_ATTRIBUTE) ?? "";
      const isSensor = element.hasAttribute(MOBILE_COLLIDER_SENSOR_ATTRIBUTE);
      const rects = element.hasAttribute(MOBILE_COLLIDER_TEXT_ATTRIBUTE)
        ? getTextLineRects(element)
        : [element.getBoundingClientRect()];
      return rects.map(
        (rect): PageCollider => ({
          id,
          element,
          isSensor,
          leftX: rect.left - halfWidth,
          rightX: rect.right - halfWidth,
          topY: rect.top + window.scrollY,
          bottomY: rect.bottom + window.scrollY,
        }),
      );
    });
    syncColliders();
  }, [physics, syncColliders]);

  const dock = useCallback(
    (x: number) => {
      isDockedRef.current = true;
      lostSinceRef.current = null;
      const halfWidth = physics.viewportCenterX;
      const clampedX = Math.min(Math.max(x, -halfWidth + BALL_RADIUS), halfWidth - BALL_RADIUS);
      physics.setPosition(clampedX, getFloorY(viewportRef.current) - BALL_RADIUS);
      syncColliders();
    },
    [physics, syncColliders],
  );

  const placeBall = useCallback(() => {
    const ball = ballRef.current;
    if (!ball) return;
    const { x, y } = physics.body;
    ball.style.setProperty(
      "transform",
      `translate3d(${x + physics.viewportCenterX - BALL_RADIUS}px, ${y - viewportRef.current.scrollY - BALL_RADIUS}px, 0)`,
    );
    applyBallSpin(ball, x, BALL_RADIUS);
  }, [physics]);

  useEffect(() => {
    measure();
    dock(SPAWN_LEFT_PX - physics.viewportCenterX);
    placeBall();

    const updateViewport = () => {
      viewportRef.current = readViewport();
    };
    const handleResize = () => {
      updateViewport();
      measure();
    };
    // A docked ball has no colliders, so only a ball in flight needs fresh rects
    const remeasureInFlight = () => {
      if (!isDockedRef.current) measure();
    };

    const interval = window.setInterval(remeasureInFlight, COLLIDER_REMEASURE_MS);
    window.addEventListener("scroll", updateViewport, { passive: true });
    window.addEventListener("resize", handleResize);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("scroll", updateViewport);
      window.removeEventListener("resize", handleResize);
    };
  }, [dock, measure, physics, placeBall]);

  // A hit flashes the element's hover state and tells listeners (the hoop)
  useEffect(() => {
    const timers = new Map<HTMLElement, number>();
    const handleHit = (id: string) => {
      emitMobileBallHit(id);
      const element = collidersRef.current.find((collider) => collider.id === id)?.element;
      if (!element) return;
      element.classList.add("is-ball-hit");
      window.clearTimeout(timers.get(element));
      timers.set(
        element,
        window.setTimeout(() => element.classList.remove("is-ball-hit"), HIT_FLASH_MS),
      );
    };
    physics.onColliderCollision = handleHit;
    hitRef.current = handleHit;
    return () => {
      physics.onColliderCollision = undefined;
      hitRef.current = undefined;
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [physics]);

  /** Stops ignoring launch-overlap colliders once the ball is clear of them. */
  const releaseIgnored = useCallback(() => {
    const ignored = ignoredRef.current;
    if (ignored.size === 0) return;
    const { x, y } = physics.body;
    const stillInside = new Set(
      collidersRef.current
        .filter(
          (collider) =>
            ignored.has(collider.id) &&
            circleIntersectsRect(x, y, BALL_RADIUS, collider.leftX, collider.rightX, collider.topY, collider.bottomY),
        )
        .map((collider) => collider.id),
    );
    if (stillInside.size === ignored.size) return;
    ignoredRef.current = stillInside;
    syncColliders();
  }, [physics, syncColliders]);

  /** Reports a hit the first frame the ball overlaps a sensor; the ball keeps flying. */
  const detectSensorHits = useCallback(() => {
    const { x, y } = physics.body;
    const touched = new Set(
      collidersRef.current
        .filter(
          (collider) =>
            collider.isSensor &&
            circleIntersectsRect(x, y, BALL_RADIUS, collider.leftX, collider.rightX, collider.topY, collider.bottomY),
        )
        .map((collider) => collider.id),
    );
    touched.forEach((id) => {
      if (!touchedSensorsRef.current.has(id)) hitRef.current?.(id);
    });
    touchedSensorsRef.current = touched;
  }, [physics]);

  useEffect(() => {
    let frame = 0;
    let lastTime = performance.now();
    let lastStoreSync = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const viewport = viewportRef.current;
      const floorY = getFloorY(viewport);
      physics.worldHeight = floorY;

      if (isDockedRef.current) {
        // Ride the dock: no physics, so content scrolls beneath the ball
        physics.body.y = floorY - BALL_RADIUS;
      } else {
        const { x: fromX, y: fromY } = physics.body;
        physics.update(dt);
        recordBallTravel(Math.hypot(physics.body.x - fromX, physics.body.y - fromY));
        releaseIgnored();
        detectSensorHits();

        const { y, vx, vy } = physics.body;
        const isOutOfView =
          y + BALL_RADIUS < viewport.scrollY || y - BALL_RADIUS > floorY;
        if (physics.ballSleeping) {
          dock(physics.body.x);
        } else if (isOutOfView && Math.hypot(vx, vy) < LOST_SPEED) {
          lostSinceRef.current ??= now;
          if (now - lostSinceRef.current > LOST_MS) dock(physics.body.x);
        } else {
          lostSinceRef.current = null;
        }
      }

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
  }, [aimStore, detectSensorHits, dock, physics, placeBall, releaseIgnored]);

  const handleLaunch = useCallback(
    (vx: number, vy: number) => {
      // A tap without a pull is not a shot
      if (vx === 0 && vy === 0) return;
      measure();
      const { x, y } = physics.body;
      ignoredRef.current = new Set(
        collidersRef.current
          .filter((collider) =>
            circleIntersectsRect(x, y, BALL_RADIUS, collider.leftX, collider.rightX, collider.topY, collider.bottomY),
          )
          .map((collider) => collider.id),
      );
      // A screen the docked ball sat over is not hit by launching from it
      touchedSensorsRef.current = ignoredRef.current;
      isDockedRef.current = false;
      lostSinceRef.current = null;
      syncColliders();
      physics.setVelocity(...capLaunch(vx, vy));
      recordShot();
    },
    [measure, physics, syncColliders],
  );

  return (
    <div ref={layerRef} className="mobile-ball-layer">
      <Ball
        physics={physics}
        aimStore={aimStore}
        onLaunch={handleLaunch}
        ballRef={ballRef}
        showScratchWork={false}
      />
    </div>
  );
};

export default MobileBall;
