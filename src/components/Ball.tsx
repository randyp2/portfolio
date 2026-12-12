import React, { useState, useEffect, useCallback, useRef } from "react";
import Arrow from "./Arrow";
import { SimplePhysics } from "../physics/SimplePhysics";
import { BALL_RADIUS, MAX_LAUNCH_SPEED } from "../typesConstants";
import thudSound from "../assets/ball-thud.mp3";
import { useWorldStore } from "../state/useWorldStore";

interface BallProps {
  physics: SimplePhysics;
  onLaunch: (vx: number, vy: number) => void;
  ballRef: React.RefObject<HTMLDivElement | null>;
  isScrolling?: boolean;
}

const Ball: React.FC<BallProps> = ({
  physics,
  onLaunch,
  ballRef,
  isScrolling = false,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [hasBeenInteractedWith, setHasBeenInteractedWith] =
    useState(false);
  const [dragStartPos, setDragStartPos] = useState({ x: 0, y: 0 });
  const [currentMouse, setCurrentMouse] = useState({ x: 0, y: 0 });
  // Brief glow after launch; local so it does not re-render the world
  const [isLaunching, setIsLaunching] = useState(false);
  const launchTimeoutRef = useRef<number>(0);
  const isLightboxOpen = useWorldStore((state) => state.isLightboxOpen);


  const handlePointerDown = (e: React.PointerEvent) => {
    // Disable dragging when lightbox is open
    if (isLightboxOpen) return;

    setHasBeenInteractedWith(true);
    setIsDragging(true);

    // Save mouse start position for consistent coordinate space
    // Both dragStartPos and currentMouse use clientX/clientY
    setDragStartPos({ x: e.clientX, y: e.clientY });
    setCurrentMouse({ x: e.clientX, y: e.clientY });
  };

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      if (!isDragging) return;
      setCurrentMouse({ x: e.clientX, y: e.clientY }); // Update current mouse position
    },
    [isDragging],
  );

  const handlePointerUp = useCallback(() => {
    if (!isDragging) return;

    // Calculate launch vector (opposite of drag direction)
    const dx: number = dragStartPos.x - currentMouse.x; // vx = x0 - x1
    const dy: number = dragStartPos.y - currentMouse.y; // vy = y0 - y1

    // Magnitude of velocity vector
    let magnitude: number = Math.sqrt(dx * dx + dy * dy); // v = sqrt(vx^2 + vy^2)
    // Scale drag distance to velocity (pixels/sec) - multiply by 12 to get good feel
    magnitude = Math.min(magnitude * 12, MAX_LAUNCH_SPEED); // Cap at max speed
    const theta: number = Math.atan2(dy, dx); // angle of vector

    const vx = magnitude * Math.cos(theta);
    const vy = magnitude * Math.sin(theta);

    onLaunch(vx, vy);
    setIsDragging(false);

    setIsLaunching(true);
    window.clearTimeout(launchTimeoutRef.current);
    launchTimeoutRef.current = window.setTimeout(() => {
      setIsLaunching(false);
    }, 400);
  }, [isDragging, dragStartPos, currentMouse, onLaunch]);

  // Sound effect on collision (muted when scrolling)
  useEffect(() => {
    // Initialize audio effect
    const audio: HTMLAudioElement = new Audio(thudSound);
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

      audio.volume = impactVolume;
      audio.currentTime = 0; // Rewind to start
      audio.play().catch((err) => console.warn("Playback error:", err));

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

  // Attach/detach global pointer move/up listeners when dragging
  useEffect(() => {
    if (!isDragging) return;
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [isDragging, handlePointerMove, handlePointerUp]);

  // Get ball center position from the ref for arrow drawing
  const getBallCenter = () => {
    if (!ballRef.current) return { x: 0, y: 0 };
    const rect = ballRef.current.getBoundingClientRect();
    return { x: rect.left + BALL_RADIUS, y: rect.top + BALL_RADIUS };
  };

  // Calculate arrow: starts at ball center, points opposite to drag direction
  const ballCenter = getBallCenter();
  const dragDeltaX = currentMouse.x - dragStartPos.x;
  const dragDeltaY = currentMouse.y - dragStartPos.y;
  const arrowEndX = ballCenter.x - dragDeltaX;
  const arrowEndY = ballCenter.y - dragDeltaY;

  return (
    <>
      <div
        ref={ballRef}
        className="portfolio-ball absolute cursor-grab select-none rounded-full border border-secondary-foreground bg-primary active:cursor-grabbing"
        data-unused={!hasBeenInteractedWith}
        style={{
          width: `${BALL_RADIUS * 2}px`,
          height: `${BALL_RADIUS * 2}px`,
          left: 0,
          top: 0,
          willChange: "transform",
          // NO transform here - animation loop controls it exclusively to prevent ghost image on re-render
          boxShadow: isLaunching
            ? "0 0 70px color-mix(in srgb, var(--primary) 80%, transparent), 0 0 28px var(--primary), inset 0 0 10px rgba(255,255,255,0.5)"
            : "0 0 32px color-mix(in srgb, var(--primary) 65%, transparent), 0 0 8px color-mix(in srgb, var(--secondary-foreground) 80%, transparent), inset 0 0 8px rgba(255,255,255,0.35)",
          transition: "box-shadow 0.3s",
        }}
        onPointerDown={handlePointerDown}
      />
      {isDragging && (
        <Arrow
          startX={ballCenter.x}
          startY={ballCenter.y}
          endX={arrowEndX}
          endY={arrowEndY}
          isVisible={isDragging}
        />
      )}
    </>
  );
};

export default Ball;
