import { motion } from "framer-motion";
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ExperienceCheckpoint } from "../components/ExperiencePath";
import { EXPERIENCE_PATH } from "../content/experience";
import { useRangeOpacity } from "../hooks/useWorldFocus";
import { useWorldStore } from "../state/useWorldStore";
import {
  EXPERIENCE_SECTION_IDS,
  type BallCoordinates,
} from "../typesConstants";

interface ExperienceProps {
  ballPositionRef: React.RefObject<BallCoordinates>;
  centerX: number;
  viewportWidth: number;
}

const CHECKPOINT_Y_PERCENT = [44, 63, 35, 61, 43] as const;
const JOURNEY_BENDS = [17, -22, 20, -18] as const;
const CHECKPOINT_X_PERCENT = 15;

const getCheckpointY = (index: number): number =>
  CHECKPOINT_Y_PERCENT[index % CHECKPOINT_Y_PERCENT.length];

const buildJourneyPath = (checkpointCount: number): string => {
  if (checkpointCount === 0) {
    return "";
  }

  const points = Array.from(
    { length: checkpointCount },
    (_, index) => ({
      x: index * 100 + CHECKPOINT_X_PERCENT,
      y: getCheckpointY(index),
    }),
  );
  const firstPoint = points[0];
  let path = `M 0 66 C 5 66, 9 ${firstPoint.y}, ${firstPoint.x} ${firstPoint.y}`;

  for (let index = 0; index < points.length - 1; index += 1) {
    const currentPoint = points[index];
    const nextPoint = points[index + 1];
    const bend = JOURNEY_BENDS[index % JOURNEY_BENDS.length];

    path += ` C ${currentPoint.x + 30} ${currentPoint.y + bend}, ${nextPoint.x - 30} ${nextPoint.y + bend}, ${nextPoint.x} ${nextPoint.y}`;
  }

  const finalPoint = points.at(-1);

  if (finalPoint) {
    path += ` C ${finalPoint.x + 24} ${finalPoint.y}, ${checkpointCount * 100 - 8} 58, ${checkpointCount * 100} 58`;
  }

  return path;
};

/** Fade for the viewport-wide checkpoint starting at checkpointStartX. */
const useCheckpointOpacity = (
  checkpointStartX: number,
  viewportWidth: number,
): number =>
  useRangeOpacity(checkpointStartX, checkpointStartX + viewportWidth);

interface JourneyCheckpointProps {
  centerX: number;
  children: React.ReactNode;
  index: number;
  viewportWidth: number;
}

/**
 * One checkpoint slot. Split out so each slot subscribes to its own fade and
 * only re-renders while the focus is near it.
 */
const JourneyCheckpoint: React.FC<JourneyCheckpointProps> = ({
  centerX,
  children,
  index,
  viewportWidth,
}) => {
  const opacity = useCheckpointOpacity(
    centerX + index * viewportWidth,
    viewportWidth,
  );

  return (
    <motion.li
      className="experience-journey-checkpoint"
      style={{
        left: `${index * viewportWidth}px`,
        width: `${viewportWidth}px`,
        "--experience-checkpoint-y": `${getCheckpointY(index)}%`,
      } as React.CSSProperties}
      animate={{
        opacity,
        scale: 0.96 + opacity * 0.04,
      }}
      transition={{
        damping: 20,
        mass: 0.5,
        stiffness: 100,
        type: "spring",
      }}
    >
      {children}
    </motion.li>
  );
};

/**
 * Spans five viewport-wide experience checkpoints across the desktop world.
 */
const Experience: React.FC<ExperienceProps> = ({
  centerX,
  viewportWidth,
}) => {
  const jumpTo = useWorldStore((state) => state.jumpTo);
  const expansionFrameRef = useRef<number>(0);
  const [expandedIndexes, setExpandedIndexes] = useState<
    ReadonlySet<number>
  >(
    () => new Set(),
  );
  const journeyPath = useMemo(
    () => buildJourneyPath(EXPERIENCE_PATH.length),
    [],
  );
  const journeyWidth = EXPERIENCE_PATH.length * viewportWidth;
  const firstCheckpointOpacity = useCheckpointOpacity(
    centerX,
    viewportWidth,
  );

  useEffect(
    () => () =>
      window.cancelAnimationFrame(expansionFrameRef.current),
    [],
  );

  const openCheckpoint = (index: number) => {
    window.cancelAnimationFrame(expansionFrameRef.current);
    jumpTo(EXPERIENCE_SECTION_IDS[index]);

    expansionFrameRef.current = window.requestAnimationFrame(() => {
      setExpandedIndexes((currentIndexes) => {
        const nextIndexes = new Set(currentIndexes);
        nextIndexes.add(index);
        return nextIndexes;
      });
    });
  };

  const toggleCheckpoint = (index: number) => {
    setExpandedIndexes((currentIndexes) => {
      const nextIndexes = new Set(currentIndexes);

      if (nextIndexes.has(index)) {
        nextIndexes.delete(index);
      } else {
        nextIndexes.add(index);
      }

      return nextIndexes;
    });
  };

  return (
    <section
      className="experience-journey"
      data-checkpoint-open={expandedIndexes.size > 0}
      style={{
        left: `${centerX}px`,
        width: `${journeyWidth}px`,
      }}
      aria-label="Experience journey"
    >
      <motion.header
        className="experience-journey-header"
        animate={{
          opacity:
            expandedIndexes.size === 0
              ? firstCheckpointOpacity
              : 0,
        }}
        transition={{ duration: 0.2 }}
      >
        <h2>EXPERIENCE</h2>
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

      <ol className="experience-journey-checkpoints">
        {EXPERIENCE_PATH.map((item, index) => (
          <JourneyCheckpoint
            key={`${item.organization}-${item.role}`}
            centerX={centerX}
            index={index}
            viewportWidth={viewportWidth}
          >
            <ExperienceCheckpoint
              expanded={expandedIndexes.has(index)}
              index={index}
              item={item}
              onSelect={() => openCheckpoint(index)}
              onToggle={() => toggleCheckpoint(index)}
              total={EXPERIENCE_PATH.length}
            />
          </JourneyCheckpoint>
        ))}
      </ol>
    </section>
  );
};

export default Experience;
