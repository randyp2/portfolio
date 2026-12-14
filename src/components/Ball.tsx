import React, { useState, useEffect, useCallback, useLayoutEffect, useRef } from "react";
import Arrow from "./Arrow";
import LaunchScratchWork, { type LaunchScratchSample } from "./LaunchScratchWork";
import { readLaunchScratchValues, type LaunchScratchValues } from "./launchScratchReel";
import { chooseScratchSide, type ScratchSide } from "./scratchSide";
import type { SimplePhysics } from "../physics/SimplePhysics";
import { BALL_RADIUS } from "../typesConstants";
import { playBallThud, unlockBallThud } from "./ballThud";
import { useStore } from "zustand";
import type { BallAimStore } from "./ballAimStore";
import { BALL_SPRITE, BALL_SPRITE_SIZE } from "./ballSprite";

const SPRITE_CLASS: Readonly<Record<string, string>> = {
  O: "portfolio-ball-leather",
  D: "portfolio-ball-seam",
  H: "portfolio-ball-highlight",
};

/**
 * Pixel basketball; `applyBallSpin` rotates it as the ball rolls. Memoized:
 * the ball re-renders on every aiming move, and its ~100 rects never change.
 */
const BallSkin: React.FC = React.memo(() => (
  <svg
    className="portfolio-ball-skin"
    viewBox={`0 0 ${BALL_SPRITE_SIZE} ${BALL_SPRITE_SIZE}`}
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    {BALL_SPRITE.flatMap((row, y) =>
      Array.from(row).map((cell, x) =>
        SPRITE_CLASS[cell] ? (
          <rect
            key={`${x}-${y}`}
            className={SPRITE_CLASS[cell]}
            x={x}
            y={y}
            width={1.04}
            height={1.04}
          />
        ) : null,
      ),
    )}
  </svg>
));

interface BallProps {
  physics: SimplePhysics;
  /** Aim state for this ball; the world ball passes `useWorldStore`. */
  aimStore: BallAimStore;
  onLaunch: (vx: number, vy: number) => void;
  ballRef: React.RefObject<HTMLDivElement | null>;
  isScrolling?: boolean;
  /**
   * Shows the launch math beside the ball while aiming and after release.
   * Phones turn it off: the notes need a wide screen.
   */
  showScratchWork?: boolean;
}

interface ReleasedNotes {
  sample: LaunchScratchSample;
  values: LaunchScratchValues;
  side: ScratchSide;
  left: number;
  top: number;
}

type ScratchNotes =
  | { phase: "settled"; sample: LaunchScratchSample }
  | { phase: "released"; notes: ReleasedNotes };

const SCRATCH_RESULT_DELAY_MS = 350;

/**
 * The ball's rect relative to its positioned container, where the arrow and
 * released notes are drawn. The world's container sits at the viewport
 * origin; an article's scrolls, so viewport coordinates would drift.
 */
const getLocalRect = (ball: HTMLElement): DOMRect => {
  const rect = ball.getBoundingClientRect();
  const origin = ball.offsetParent?.getBoundingClientRect();
  return origin
    ? new DOMRect(rect.left - origin.left, rect.top - origin.top, rect.width, rect.height)
    : rect;
};

const Ball: React.FC<BallProps> = ({
  physics,
  aimStore,
  onLaunch,
  ballRef,
  isScrolling = false,
  showScratchWork = true,
}) => {
  const [hasBeenInteractedWith, setHasBeenInteractedWith] =
    useState(false);
  const dragStartRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  // Brief glow after launch; local so it does not re-render the world
  const [isLaunching, setIsLaunching] = useState(false);
  const [scratchNotes, setScratchNotes] = useState<ScratchNotes | null>(null);
  // Last side the notes used; the next aim keeps it until it clearly flips
  const scratchSideRef = useRef<ScratchSide>("right");
  const launchTimeoutRef = useRef<number>(0);
  const isLightboxOpen = useStore(aimStore, (state) => state.isLightboxOpen);
  const ballLaunch = useStore(aimStore, (state) => state.isLightboxOpen ? null : state.ballLaunch);

  const clearDrag = useCallback(() => {
    dragStartRef.current = null;
    aimStore.getState().setBallPull(null);
  }, [aimStore]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (isLightboxOpen || event.button !== 0 || dragStartRef.current) return;

    dragStartRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    // Keeps the rest of this drag, including the release, coming to the page
    // even after the pointer leaves the window
    event.currentTarget.setPointerCapture(event.pointerId);
    unlockBallThud();
    setScratchNotes(null);
    setHasBeenInteractedWith(true);
  };

  // Sound effect on collision (muted when scrolling)
  useEffect(() => {
    let impactVolume: number = 1; // Base value
    const impactDamper: number = 0.7; // Reduce volume of subsequent impacts
    const minimumAudibleImpactSpeed: number = 80;

    // Connect to physics launch event to reset volume
    physics.onLaunch = () => {
      impactVolume = 1; // Reset volume on launch
    };

    // Connect to physics collision event
    physics.onCollision = (impactSpeed: number) => {
      // Mute sound when user is scrolling via scrollbar
      if (
        isScrolling ||
        impactSpeed < minimumAudibleImpactSpeed ||
        impactVolume <= 0
      ) {
        return;
      }

      playBallThud(impactVolume);

      impactVolume *= impactDamper; // Reduce volume for next impact
      if (impactVolume <= 0.1) impactVolume = 0;
    };

    // Cleanup
    return () => {
      physics.onLaunch = undefined;
      physics.onCollision = undefined;
    };
  }, [physics, isScrolling]);

  useEffect(() => () => window.clearTimeout(launchTimeoutRef.current), []);

  useEffect(() => {
    if (!ballLaunch || !showScratchWork) return;
    const timeout = window.setTimeout(() => {
      const { ballLaunch: currentLaunch, ballY } = aimStore.getState();
      if (currentLaunch !== ballLaunch) return;
      setScratchNotes({
        phase: "settled",
        sample: { launch: ballLaunch, ballY, floorY: physics.worldHeight, gravity: physics.ballGravityY },
      });
    }, SCRATCH_RESULT_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [aimStore, ballLaunch, physics, showScratchWork]);

  useEffect(() => {
    if (isLightboxOpen) return;

    const updatePull = (event: PointerEvent): boolean => {
      const dragStart = dragStartRef.current;
      if (dragStart?.pointerId !== event.pointerId) return false;
      aimStore.getState().setBallPull({
        x: dragStart.x - event.clientX,
        y: dragStart.y - event.clientY,
      });
      return true;
    };

    /** Launches with the current aim and ends the drag. */
    const launchFromAim = () => {
      const { ballLaunch: launch, ballY } = aimStore.getState();
      const ball = ballRef.current;
      if (showScratchWork && launch && ball) {
        const rect = getLocalRect(ball);
        const values = readLaunchScratchValues(ball);
        const sample = { launch, ballY, floorY: physics.worldHeight, gravity: physics.ballGravityY };
        setScratchNotes((current) => ({
          phase: "released",
          notes: {
            left: rect.left + rect.width / 2,
            top: rect.top + ball.clientTop,
            values,
            side: scratchSideRef.current,
            sample: current?.phase === "settled" ? current.sample : sample,
          },
        }));
      }
      clearDrag();
      onLaunch(launch?.vx ?? 0, launch?.vy ?? 0);

      setIsLaunching(true);
      window.clearTimeout(launchTimeoutRef.current);
      launchTimeoutRef.current = window.setTimeout(() => setIsLaunching(false), 400);
    };

    const release = (event: PointerEvent) => {
      if (updatePull(event)) launchFromAim();
    };

    const isDragging = (event: PointerEvent): boolean =>
      dragStartRef.current?.pointerId === event.pointerId;

    /**
     * A move with no button held means the release happened where the page
     * could not see it (outside the window). Shoot with the aim the player
     * last saw instead of leaving the drag stuck to the next click.
     */
    const move = (event: PointerEvent) => {
      if (!isDragging(event)) return;
      if (event.buttons === 0) {
        launchFromAim();
        return;
      }
      updatePull(event);
    };

    // Capture also ends without a pointerup when the browser drops it
    const loseCapture = (event: PointerEvent) => {
      if (isDragging(event)) launchFromAim();
    };

    const cancel = (event: PointerEvent) => {
      if (isDragging(event)) clearDrag();
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", release);
    window.addEventListener("lostpointercapture", loseCapture);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", clearDrag);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("lostpointercapture", loseCapture);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", clearDrag);
      clearDrag();
    };
  }, [aimStore, ballRef, physics, isLightboxOpen, clearDrag, onLaunch, showScratchWork]);

  const ballRect = ballLaunch && ballRef.current ? getLocalRect(ballRef.current) : undefined;
  const scratchSide = ballLaunch && ballRect
    ? chooseScratchSide(
        ballLaunch.offset.x,
        ballRect.left + BALL_RADIUS,
        window.innerWidth,
        scratchSideRef.current,
      )
    : scratchSideRef.current;

  useLayoutEffect(() => {
    scratchSideRef.current = scratchSide;
  }, [scratchSide]);
  const sample = scratchNotes?.phase === "settled" ? scratchNotes.sample : undefined;
  const releasedNotes = scratchNotes?.phase === "released" ? scratchNotes.notes : null;

  return (
    <>
      <div
        ref={ballRef}
        className="portfolio-ball absolute cursor-grab touch-none select-none rounded-full active:cursor-grabbing"
        data-unused={!hasBeenInteractedWith}
        style={{
          width: `${BALL_RADIUS * 2}px`,
          height: `${BALL_RADIUS * 2}px`,
          left: 0,
          top: 0,
          willChange: "transform",
          // NO transform here - animation loop controls it exclusively to prevent ghost image on re-render
          boxShadow: isLaunching
            ? "0 0 70px color-mix(in srgb, var(--ball-leather) 75%, transparent), 0 0 24px var(--ball-leather)"
            : "0 0 30px color-mix(in srgb, var(--ball-leather) 45%, transparent), 0 0 8px color-mix(in srgb, var(--ball-leather) 60%, transparent)",
          transition: "box-shadow 0.3s",
        }}
        onPointerDown={handlePointerDown}
      >
        <BallSkin />
        {showScratchWork && ballLaunch && (
          <LaunchScratchWork
            aimStore={aimStore}
            launch={ballLaunch}
            physics={physics}
            sample={sample}
            side={scratchSide}
          />
        )}
      </div>
      {ballLaunch && ballRect && (
        <Arrow
          startX={ballRect.left + BALL_RADIUS}
          startY={ballRect.top + BALL_RADIUS}
          endX={ballRect.left + BALL_RADIUS + ballLaunch.offset.x}
          endY={ballRect.top + BALL_RADIUS + ballLaunch.offset.y}
          isVisible
        />
      )}
      {releasedNotes && (
        <div
          className="launch-scratch-release"
          style={{ left: releasedNotes.left, top: releasedNotes.top }}
          aria-hidden="true"
          onAnimationEnd={() => setScratchNotes(null)}
        >
          <LaunchScratchWork
            aimStore={aimStore}
            launch={releasedNotes.sample.launch}
            physics={physics}
            sample={releasedNotes.sample}
            frozenValues={releasedNotes.values}
            side={releasedNotes.side}
          />
        </div>
      )}
    </>
  );
};

export default Ball;
