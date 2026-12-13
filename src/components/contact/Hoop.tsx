import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import React, { useEffect, useRef } from "react";
import {
  useColliderBounds,
  type ColliderBoundsHandler,
} from "../../hooks/useColliderBounds";
import { HOOP_BACKBOARD_COLLIDER, HOOP_LIP_COLLIDER } from "./hoopIds";

/** Pixel net: rows of diamonds, drawn on an 8 x 6 grid. */
const NET_ROWS = [
  "X.X.X.X.",
  ".X.X.X.X",
  "X.X.X.X.",
  ".X.X.X..",
  "..X.X.X.",
  "...X.X..",
] as const;

interface HoopProps {
  /** The gap the ball drops through; the parent watches it to count baskets. */
  openingRef: React.RefObject<HTMLDivElement | null>;
  /** Changes on each basket; every change swishes the net. */
  basketKey: number;
  layoutKey: number;
  onBoundsChange?: ColliderBoundsHandler;
}

/**
 * A side-on pixel basketball hoop standing on the world floor. The backboard
 * and the rim's front lip are colliders; between them is a gap the ball can
 * fall through.
 */
const Hoop: React.FC<HoopProps> = ({
  openingRef,
  basketKey,
  layoutKey,
  onBoundsChange,
}) => {
  const backboardRef = useRef<HTMLDivElement>(null);
  const lipRef = useRef<HTMLDivElement>(null);
  const net = useAnimationControls();
  const shouldReduceMotion = useReducedMotion();

  useColliderBounds(backboardRef, HOOP_BACKBOARD_COLLIDER, onBoundsChange, layoutKey);
  useColliderBounds(lipRef, HOOP_LIP_COLLIDER, onBoundsChange, layoutKey);

  useEffect(() => {
    if (basketKey === 0 || shouldReduceMotion) return;
    void net.start({
      scaleY: [1, 1.35, 0.9, 1.08, 1],
      transition: { duration: 0.6, ease: "easeOut" },
    });
  }, [basketKey, net, shouldReduceMotion]);

  return (
    <div className="contact-hoop" aria-hidden="true">
      <div ref={backboardRef} className="contact-hoop-backboard" />
      <div className="contact-hoop-pole" />
      <div className="contact-hoop-rim">
        <div ref={lipRef} className="contact-hoop-lip" />
        <div ref={openingRef} className="contact-hoop-opening" />
      </div>
      <motion.svg
        className="contact-hoop-net"
        viewBox="0 0 8 6"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        animate={net}
      >
        {NET_ROWS.flatMap((row, y) =>
          Array.from(row).map((cell, x) =>
            cell === "X" ? (
              <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} />
            ) : null,
          ),
        )}
      </motion.svg>
    </div>
  );
};

export default Hoop;
