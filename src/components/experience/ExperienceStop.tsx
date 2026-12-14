import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import React, { useEffect, useRef, useState } from "react";
import type { ExperiencePathItem } from "../../content/experience";
import {
  useColliderBounds,
  type ColliderBoundsHandler,
} from "../../hooks/useColliderBounds";
import { useFirstInView } from "../../hooks/useFirstInView";
import { useMobileBallHits } from "../../hooks/useMobileBallHits";
import { recordLevel } from "../../state/runStats";
import { useWorldStore } from "../../state/useWorldStore";
import CountUp from "./CountUp";
import PixelEmblem from "./PixelEmblem";
import {
  ReadoutCommand,
  ReadoutLine,
  ReadoutPrint,
  TermReadout,
} from "../terminal/TermReadout";

/** Boot timing (ms after arrival): win lines print one by one, then the stack. */
const LINE_DELAY_MS = 880;
const LINE_STAGGER_MS = 150;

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
  /** On the phone page: boots in when scrolled into view and reacts to the mobile ball. */
  isOnMobilePage?: boolean;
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
 * its wins and stack. In the desktop world or on the phone page it boots in
 * the first time it comes on screen, and the emblem and title react to ball
 * hits. Otherwise it renders statically.
 */
const ExperienceStop: React.FC<ExperienceStopProps> = ({
  item,
  level,
  levelCount,
  world,
  isOnMobilePage = false,
}) => {
  const isInWorld = world !== undefined;
  const isPlayable = isInWorld || isOnMobilePage;
  const colliderPrefix = `Experience-${item.organization}-${item.role}`;
  const articleRef = useRef<HTMLElement>(null);
  const emblemRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLHeadingElement>(null);
  const roleJolt = useAnimationControls();
  const shouldReduceMotion = useReducedMotion();
  const [hasArrivedInWorld, setHasArrivedInWorld] = useState(false);
  const hasArrivedOnPage = useFirstInView(articleRef, isOnMobilePage);
  const hasArrived = isInWorld ? hasArrivedInWorld : !isOnMobilePage || hasArrivedOnPage;
  const layoutKey = world?.layoutKey ?? 0;
  const slotStart = world?.slotStart ?? 0;
  const slotEnd = world?.slotEnd ?? 0;

  const isFocusInSlot = useWorldStore(
    (state) => state.focusX >= slotStart && state.focusX < slotEnd,
  );
  const worldEmblemHit = useHitSequence(`${colliderPrefix}-emblem`);
  const worldRoleHit = useHitSequence(`${colliderPrefix}-role`);
  const pageEmblemHit = useMobileBallHits(`${colliderPrefix}-emblem`, isOnMobilePage);
  const pageRoleHit = useMobileBallHits(`${colliderPrefix}-role`, isOnMobilePage);
  const emblemHit = isInWorld ? worldEmblemHit : pageEmblemHit;
  const roleHit = isInWorld ? worldRoleHit : pageRoleHit;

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

  // The boot-in plays once, the first time the level comes on screen. Every
  // arrival counts the level for the run, so a fresh run counts it again.
  useEffect(() => {
    if (!isInWorld || !isFocusInSlot) return;
    setHasArrivedInWorld(true);
    // A level that has not started yet is not counted as cleared
    if (!item.isUpcoming) recordLevel(level);
  }, [isFocusInSlot, isInWorld, item.isUpcoming, level]);

  useEffect(() => {
    if (hasArrivedOnPage && !item.isUpcoming) recordLevel(level);
  }, [hasArrivedOnPage, item.isUpcoming, level]);

  useEffect(() => {
    if (roleHit === undefined || shouldReduceMotion) return;
    void roleJolt.start({
      y: [0, 5, -2, 0],
      transition: { duration: 0.45, ease: "easeOut" },
    });
  }, [roleHit, roleJolt, shouldReduceMotion]);

  const levelLabel = String(level).padStart(2, "0");
  const logName = item.logName ?? toLogName(item.organization);
  const shouldCount = isPlayable && hasArrived && !shouldReduceMotion;
  const pageColliderId = (part: string) =>
    isOnMobilePage ? `${colliderPrefix}-${part}` : undefined;
  const stackCommandDelay =
    LINE_DELAY_MS + item.highlights.length * LINE_STAGGER_MS + 150;

  return (
    <article
      ref={articleRef}
      className="experience-stop"
      data-mode={isInWorld ? "world" : "static"}
      data-boot={isPlayable ? (hasArrived ? "play" : "armed") : undefined}
      data-upcoming={item.isUpcoming === true}
    >
      <div
        ref={emblemRef}
        className="experience-emblem"
        data-collider-id={pageColliderId("emblem")}
      >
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
              <i
                key={index}
                data-filled={index < (item.isUpcoming ? level - 1 : level)}
                data-loading={item.isUpcoming === true && index === level - 1}
              />
            ))}
          </span>
          <time>{item.period}</time>
          {item.isUpcoming && (
            <span className="experience-stop-incoming">Incoming</span>
          )}
        </p>

        <motion.h3
          ref={roleRef}
          className="experience-stop-role"
          data-collider-id={pageColliderId("role")}
          data-collider-text={isOnMobilePage ? "" : undefined}
          animate={roleJolt}
        >
          {item.role}
        </motion.h3>
        <p className="experience-stop-organization">{item.organization}</p>

        <TermReadout title={`~/experience/${logName}.log`}>
          <ReadoutCommand text="cat wins.log" delayMs={400} />
          <ul className="term-readout-lines">
            {item.highlights.map((highlight, index) => (
              <ReadoutLine
                key={highlight.title}
                label={highlight.title}
                delayMs={LINE_DELAY_MS + index * LINE_STAGGER_MS}
                value={
                  highlight.figure ? (
                    <strong className="term-readout-figure">
                      <CountUp
                        value={highlight.figure}
                        play={shouldCount}
                        delayMs={LINE_DELAY_MS + index * LINE_STAGGER_MS}
                      />
                    </strong>
                  ) : item.isUpcoming ? (
                    <span className="term-readout-queued">[queued]</span>
                  ) : (
                    <span className="term-readout-ok">[ok]</span>
                  )
                }
              />
            ))}
          </ul>
          {item.isUpcoming ? (
            <ReadoutPrint delayMs={stackCommandDelay} className="term-readout-tail">
              {"> loading next level..."}
              <span className="term-readout-caret" aria-hidden="true" />
            </ReadoutPrint>
          ) : (
            <>
              <ReadoutCommand text="ls stack/" delayMs={stackCommandDelay} typeMs={320} />
              <ReadoutPrint delayMs={stackCommandDelay + 400} className="term-readout-tail">
                <span className="sr-only">Stack: </span>
                {item.tags.join("  ")}
                <span className="term-readout-caret" aria-hidden="true" />
              </ReadoutPrint>
            </>
          )}
        </TermReadout>
      </div>
    </article>
  );
};

export default ExperienceStop;
