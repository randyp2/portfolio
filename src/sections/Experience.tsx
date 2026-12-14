import { motion } from "framer-motion";
import React, { useMemo } from "react";
import ExperienceStop from "../components/experience/ExperienceStop";
import { EXPERIENCE_PATH } from "../content/experience";
import type { ColliderBoundsHandler } from "../hooks/useColliderBounds";
import { useRangeOpacity } from "../hooks/useWorldFocus";
import type { BallCoordinates } from "../typesConstants";

interface ExperienceProps {
  ballPositionRef: React.RefObject<BallCoordinates>;
  centerX: number;
  viewportWidth: number;
  onBoundsChange?: ColliderBoundsHandler;
}

/** Where the route passes under each stop, as a percent of the section height. */
const ROUTE_Y_PERCENT = [80, 77, 81, 77, 80] as const;
/** Stops and their route nodes sit this far into their viewport-wide slot. */
const STOP_X_PERCENT = 10;

const getRouteY = (index: number): number =>
  ROUTE_Y_PERCENT[index % ROUTE_Y_PERCENT.length];

/** A dotted route that enters from the left and passes under every stop. */
const buildJourneyPath = (stopCount: number): string => {
  if (stopCount === 0) return "";

  const points = Array.from({ length: stopCount }, (_, index) => ({
    x: index * 100 + STOP_X_PERCENT,
    y: getRouteY(index),
  }));
  const [first] = points;
  let path = `M 0 ${first.y + 4} C 4 ${first.y + 4}, 6 ${first.y}, ${first.x} ${first.y}`;

  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    path += ` C ${current.x + 45} ${current.y}, ${next.x - 45} ${next.y}, ${next.x} ${next.y}`;
  }

  const last = points[points.length - 1];
  path += ` C ${last.x + 40} ${last.y}, ${stopCount * 100 - 20} ${last.y - 4}, ${stopCount * 100} ${last.y - 4}`;
  return path;
};

interface JourneySlotProps {
  centerX: number;
  children: React.ReactNode;
  index: number;
  viewportWidth: number;
}

/**
 * One viewport-wide slot. Split out so each slot subscribes to its own fade
 * and only re-renders while the focus is near it.
 */
const JourneySlot: React.FC<JourneySlotProps> = ({
  centerX,
  children,
  index,
  viewportWidth,
}) => {
  const slotStartX = centerX + index * viewportWidth;
  const opacity = useRangeOpacity(slotStartX, slotStartX + viewportWidth);

  return (
    <motion.li
      className="experience-journey-slot"
      style={
        {
          left: `${index * viewportWidth}px`,
          width: `${viewportWidth}px`,
          "--experience-stop-x": `${STOP_X_PERCENT}%`,
          "--experience-route-y": `${getRouteY(index)}%`,
        } as React.CSSProperties
      }
      animate={{ opacity }}
      transition={{ type: "spring", damping: 20, mass: 0.5, stiffness: 100 }}
    >
      <span className="experience-journey-level" aria-hidden="true">
        {String(index + 1).padStart(2, "0")}
      </span>
      {children}
    </motion.li>
  );
};

/**
 * Spans five viewport-wide experience stops across the desktop world, tied
 * together by a dotted route. Each role is a level that boots in on arrival.
 */
const Experience: React.FC<ExperienceProps> = ({
  centerX,
  viewportWidth,
  onBoundsChange,
}) => {
  const journeyPath = useMemo(
    () => buildJourneyPath(EXPERIENCE_PATH.length),
    [],
  );
  const headerOpacity = useRangeOpacity(centerX, centerX + viewportWidth);

  return (
    <section
      className="experience-journey"
      style={{
        left: `${centerX}px`,
        width: `${EXPERIENCE_PATH.length * viewportWidth}px`,
      }}
      aria-labelledby="experience-journey-title"
    >
      <motion.header
        className="experience-journey-header"
        animate={{ opacity: headerOpacity }}
        transition={{ duration: 0.2 }}
      >
        <h2 id="experience-journey-title">EXPERIENCE</h2>
        <p>There was no straight line. That was the point.</p>
      </motion.header>

      <svg
        className="experience-journey-route"
        viewBox={`0 0 ${EXPERIENCE_PATH.length * 100} 100`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d={journeyPath} />
      </svg>

      <ol className="experience-journey-slots">
        {EXPERIENCE_PATH.map((item, index) => (
          <JourneySlot
            key={`${item.organization}-${item.role}`}
            centerX={centerX}
            index={index}
            viewportWidth={viewportWidth}
          >
            <ExperienceStop
              item={item}
              level={index + 1}
              levelCount={EXPERIENCE_PATH.length}
              world={{
                // focusX equals a slot's left x while that slot fills the screen
                slotStart: centerX + (index - 0.5) * viewportWidth,
                slotEnd: centerX + (index + 0.5) * viewportWidth,
                layoutKey: centerX + viewportWidth,
                onBoundsChange,
              }}
            />
          </JourneySlot>
        ))}
      </ol>
    </section>
  );
};

// Memoized: the world re-renders when skill blocks spawn, and sections need not
export default React.memo(Experience);
