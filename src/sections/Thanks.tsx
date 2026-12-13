import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import React, { useEffect, useState } from "react";
import Fireworks from "../components/thanks/Fireworks";
import RunCard from "../components/thanks/RunCard";
import Skyline, { type SkylineCity } from "../components/thanks/Skyline";
import { CONTACT_EMAIL } from "../content/contact";
import { useRangeOpacity } from "../hooks/useWorldFocus";
import { getRunSnapshot, resetRun, type RunSnapshot } from "../state/runStats";
import { useWorldStore } from "../state/useWorldStore";
import { WORLD_FLOOR_OFFSET } from "../typesConstants";

interface ThanksProps {
  centerX: number;
  viewportWidth: number;
}

/** How long the credits roll; also drives the roll's CSS animation. */
const CREDITS_MS = 12000;
/** The screen glitches, and the city swaps to Chicago halfway through. */
const GLITCH_MS = 1100;
/** Chicago builds itself and its title card holds before the end screen. */
const ARRIVAL_MS = 3400;

const CREDITS = [
  { role: "A game by", name: "Randy Pahang II" },
  { role: "Built with", name: "React, TypeScript, and a homemade physics engine" },
  { role: "Starring", name: "One pixel basketball" },
  { role: "Sound", name: "One thud, on repeat" },
  { role: "Filmed on location", name: "Las Vegas, NV" },
  { role: "Next level", name: "Chicago · Incoming at Wolverine Trading, Summer 2027" },
  { role: "Special thanks", name: "You, for playing" },
] as const;

/** Fixed star positions (percent of the sky), so the sky is the same every visit. */
const STARS = Array.from({ length: 46 }, (_, index) => ({
  x: (index * 37.1) % 100,
  y: (index * 53.7) % 62,
  size: index % 5 === 0 ? 3 : 2,
  delayMs: (index * 610) % 4200,
}));

type Phase = "waiting" | "credits" | "glitch" | "arrival" | "card";

/** Timed phases and where each one leads. */
const PHASE_STEPS: Partial<Record<Phase, { ms: number; next: Phase }>> = {
  credits: { ms: CREDITS_MS, next: "glitch" },
  glitch: { ms: GLITCH_MS, next: "arrival" },
  arrival: { ms: ARRIVAL_MS, next: "card" },
};

/**
 * The finale, played like a film ending: credits roll over a pixel Las Vegas
 * skyline, the screen glitches, and the city rebuilds as Chicago, the next
 * level. Then the arcade end screen shows this visitor's run. Every ball
 * launch here sets off fireworks. "Play again" starts a fresh run from the
 * beginning, back in Las Vegas.
 */
const Thanks: React.FC<ThanksProps> = ({ centerX, viewportWidth }) => {
  const jumpTo = useWorldStore((state) => state.jumpTo);
  const shouldReduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("waiting");
  const [run, setRun] = useState<RunSnapshot | null>(null);
  const [city, setCity] = useState<SkylineCity>("vegas");
  const opacity = useRangeOpacity(centerX - 400, centerX + 400);
  // focusX equals the section's left x while it fills the screen, and the
  // camera stops there, so anything past the halfway point is "here"
  const isInFocus = useWorldStore(
    (state) => state.focusX >= centerX - viewportWidth / 2,
  );

  useEffect(() => {
    if (!isInFocus || phase !== "waiting") return;
    if (shouldReduceMotion) {
      setCity("chicago");
      setPhase("card");
    } else {
      setPhase("credits");
    }
  }, [isInFocus, phase, shouldReduceMotion]);

  useEffect(() => {
    const step = PHASE_STEPS[phase];
    if (!step) return;
    const timer = window.setTimeout(() => setPhase(step.next), step.ms);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // The swap hides behind the worst of the glitch
  useEffect(() => {
    if (phase !== "glitch") return;
    const timer = window.setTimeout(() => setCity("chicago"), GLITCH_MS / 2);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // The run is read once, when the end screen appears
  useEffect(() => {
    if (phase === "card") setRun(getRunSnapshot());
  }, [phase]);

  const playAgain = () => {
    resetRun();
    setRun(null);
    setCity("vegas");
    setPhase("waiting");
    jumpTo("intro");
  };

  return (
    <motion.section
      className="thanks-section absolute top-0 h-screen"
      aria-label="Thanks for playing"
      data-phase={phase}
      style={{ left: `${centerX}px`, width: `${viewportWidth}px` }}
      animate={{ opacity }}
      transition={{ type: "spring", stiffness: 100, damping: 20, mass: 0.5 }}
    >
      <div className="thanks-sky" aria-hidden="true">
        {STARS.map((star, index) => (
          <i
            key={index}
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: star.size,
              height: star.size,
              animationDelay: `${star.delayMs}ms`,
            }}
          />
        ))}
      </div>

      <Fireworks isActive={isInFocus} />

      <div
        className="thanks-stage"
        style={{ bottom: `calc(${WORLD_FLOOR_OFFSET}px + clamp(6rem, 16vh, 10rem))` }}
      >
        <AnimatePresence mode="wait">
          {phase === "credits" && (
            <motion.div
              key="credits"
              className="thanks-credits"
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="thanks-credits-window">
                <div
                  className="thanks-credits-roll"
                  style={{ "--credits-ms": `${CREDITS_MS}ms` } as React.CSSProperties}
                >
                  {CREDITS.map((credit) => (
                    <p key={credit.role}>
                      <span>{credit.role}</span>
                      {credit.name}
                    </p>
                  ))}
                </div>
              </div>
              <button
                type="button"
                className="thanks-skip"
                onClick={() => setPhase("glitch")}
              >
                Skip ▸
              </button>
            </motion.div>
          )}

          {phase === "arrival" && (
            <motion.div
              key="arrival"
              className="thanks-arrival"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.9, duration: 0.5, ease: "easeOut" }}
            >
              <h2 className="thanks-arrival-city">CHICAGO</h2>
              <p>Summer 2027 · Wolverine Trading</p>
            </motion.div>
          )}

          {phase === "card" && run && (
            <motion.div
              key="card"
              className="thanks-end"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            >
              <h2 className="thanks-title">
                THANKS FOR
                <br />
                PLAYING.
              </h2>
              <p className="thanks-next">
                <span>Next level ▸ Chicago</span>
                Incoming at Wolverine Trading · Summer 2027
              </p>
              <RunCard run={run} shouldCount={!shouldReduceMotion} />
              <div className="thanks-actions">
                <button type="button" onClick={playAgain}>
                  ▸ Play again
                </button>
                <a href={`mailto:${CONTACT_EMAIL}`}>▸ Email Randy</a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="thanks-city" style={{ bottom: `${WORLD_FLOOR_OFFSET}px` }}>
        {/* Keyed by city so Chicago builds itself up when it arrives */}
        <Skyline key={city} city={city} />
      </div>

      {phase === "glitch" && <div className="thanks-glitch" aria-hidden="true" />}
    </motion.section>
  );
};

export default Thanks;
