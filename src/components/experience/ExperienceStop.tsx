import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import React, { useEffect, useRef, useState } from "react";
import type { ExperiencePathItem } from "../../content/experience";
import {
  useColliderBounds,
  type ColliderBoundsHandler,
} from "../../hooks/useColliderBounds";
import { useWorldStore } from "../../state/useWorldStore";
import CountUp from "./CountUp";
import PixelEmblem from "./PixelEmblem";

/** When the terminal's figures start counting, relative to arrival (matches the CSS). */
const FIGURE_COUNT_DELAY_MS = 900;

/** Places a stop in the desktop world. Without it, the stop renders statically. */
export interface ExperienceStopWorld {
  /** Focus x range (see WorldState.focusX) where this stop is on screen. */
  slotStart: number;
  slotEnd: number;
  /** Changes when the stop moves, so its colliders re-measure. */
  layoutKey: number;
  onBoundsChange?: ColliderBoundsHandler;
}

interface ExperienceStopProps {
  item: ExperiencePathItem;
  /** 1-based position on the journey, shown as the level. */
  level: number;
  levelCount: number;
  world?: ExperienceStopWorld;
}

/** "JT4, LLC · Telemetry Team" -> "jt4", for the terminal's file name. */
const toLogName = (organization: string): string =>
  organization.split(/[\s,]/)[0].toLowerCase();

/** Hit sequence for one collider, or undefined until it is first hit. */
const useHitSequence = (colliderTitle: string): number | undefined =>
  useWorldStore((state) =>
    state.lastColliderHit?.title === colliderTitle
      ? state.lastColliderHit.sequence
      : undefined,
  );

/**
 * One role as a game level: a pixel-art emblem beside a terminal readout of
 * its wins and stack. In the world it boots in the first time it comes on
 * screen, and the emblem and title react to ball hits.
 */
const ExperienceStop: React.FC<ExperienceStopProps> = ({
  item,
  level,
  levelCount,
  world,
}) => {
  const isInWorld = world !== undefined;
  const colliderPrefix = `Experience-${item.organization}-${item.role}`;
  const emblemRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLHeadingElement>(null);
  const roleJolt = useAnimationControls();
  const shouldReduceMotion = useReducedMotion();
  const [hasArrivedInWorld, setHasArrivedInWorld] = useState(false);
  const hasArrived = !isInWorld || hasArrivedInWorld;
  const layoutKey = world?.layoutKey ?? 0;
  const slotStart = world?.slotStart ?? 0;
  const slotEnd = world?.slotEnd ?? 0;

  const isFocusInSlot = useWorldStore(
    (state) => state.focusX >= slotStart && state.focusX < slotEnd,
  );
  const emblemHit = useHitSequence(`${colliderPrefix}-emblem`);
  const roleHit = useHitSequence(`${colliderPrefix}-role`);

  useColliderBounds(
    emblemRef,
    `${colliderPrefix}-emblem`,
    world?.onBoundsChange,
    layoutKey,
  );
  useColliderBounds(
    roleRef,
    `${colliderPrefix}-role`,
    world?.onBoundsChange,
    layoutKey,
  );

  // The boot-in plays once, the first time the level comes on screen
  useEffect(() => {
    if (isInWorld && isFocusInSlot) setHasArrivedInWorld(true);
  }, [isFocusInSlot, isInWorld]);

  useEffect(() => {
    if (roleHit === undefined || shouldReduceMotion) return;
    void roleJolt.start({
      y: [0, 5, -2, 0],
      transition: { duration: 0.45, ease: "easeOut" },
    });
  }, [roleHit, roleJolt, shouldReduceMotion]);

  const levelLabel = String(level).padStart(2, "0");
  const logName = toLogName(item.organization);
  const shouldCount = isInWorld && hasArrived && !shouldReduceMotion;

  return (
    <article
      className="experience-stop"
      data-mode={isInWorld ? "world" : "static"}
      data-arrived={hasArrived}
    >
      <div ref={emblemRef} className="experience-emblem">
        <PixelEmblem
          emblem={item.emblem}
          glitchKey={shouldReduceMotion ? undefined : emblemHit}
        />
      </div>

      <div className="experience-stop-info">
        <p className="experience-stop-level">
          <span className="experience-stop-level-label">LVL {levelLabel}</span>
          <span
            className="experience-xp"
            role="img"
            aria-label={`Level ${level} of ${levelCount}`}
          >
            {Array.from({ length: levelCount }, (_, index) => (
              <i key={index} data-filled={index < level} />
            ))}
          </span>
          <time>{item.period}</time>
        </p>

        <motion.h3
          ref={roleRef}
          className="experience-stop-role"
          animate={roleJolt}
        >
          {item.role}
        </motion.h3>
        <p className="experience-stop-organization">{item.organization}</p>

        <div className="experience-terminal">
          <div className="experience-terminal-bar" aria-hidden="true">
            <i />
            <i />
            <i />
            <span>~/experience/{logName}.log</span>
          </div>
          <p className="experience-terminal-command" aria-hidden="true">
            <span style={{ "--chars": 12 } as React.CSSProperties}>
              cat wins.log
            </span>
          </p>
          <ul className="experience-terminal-wins">
            {item.highlights.map((highlight) => (
              <li key={highlight.title}>
                <span className="experience-terminal-win">{highlight.title}</span>
                <span className="experience-terminal-leader" aria-hidden="true" />
                {highlight.figure ? (
                  <strong className="experience-terminal-figure">
                    <CountUp
                      value={highlight.figure}
                      play={shouldCount}
                      delayMs={FIGURE_COUNT_DELAY_MS}
                    />
                  </strong>
                ) : (
                  <span className="experience-terminal-ok">[ok]</span>
                )}
              </li>
            ))}
          </ul>
          <p className="experience-terminal-command" aria-hidden="true">
            <span style={{ "--chars": 9 } as React.CSSProperties}>
              ls stack/
            </span>
          </p>
          <p className="experience-terminal-stack">
            <span className="sr-only">Stack: </span>
            {item.tags.join("  ")}
            <span className="experience-terminal-caret" aria-hidden="true" />
          </p>
        </div>
      </div>
    </article>
  );
};

export default ExperienceStop;
