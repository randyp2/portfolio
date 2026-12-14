import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import React from "react";
import { CONTACT_EMAIL } from "../../content/contact";
import Fireworks from "./Fireworks";
import RunCard from "./RunCard";
import Skyline from "./Skyline";
import { CREDITS_MS, type FinaleState } from "./useFinalePhases";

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

interface FinaleSceneProps {
  finale: FinaleState;
  /** Fireworks answer ball launches only while the finale is on screen. */
  isActive: boolean;
  /** Distance from the section's bottom to the floor the city stands on. */
  floorOffsetPx: number;
  /** Runs after the finale resets; takes the visitor back to the start. */
  onPlayAgain: () => void;
}

/**
 * Everything inside the finale section: the starry sky, fireworks, the
 * credits / arrival / end-card stage, the skyline, and the glitch overlay.
 * The parent section must have the `thanks-section` class and
 * `data-phase={finale.phase}`, which the styles key off.
 */
const FinaleScene: React.FC<FinaleSceneProps> = ({
  finale,
  isActive,
  floorOffsetPx,
  onPlayAgain,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const { phase, run, city, skip, restart } = finale;

  const playAgain = () => {
    restart();
    onPlayAgain();
  };

  return (
    <>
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

      <Fireworks isActive={isActive} />

      <div
        className="thanks-stage"
        style={{ bottom: `calc(${floorOffsetPx}px + clamp(6rem, 16vh, 10rem))` }}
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
              <button type="button" className="thanks-skip" onClick={skip}>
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

      <div className="thanks-city" style={{ bottom: `${floorOffsetPx}px` }}>
        {/* Keyed by city so Chicago builds itself up when it arrives */}
        <Skyline key={city} city={city} />
      </div>

      {phase === "glitch" && <div className="thanks-glitch" aria-hidden="true" />}
    </>
  );
};

export default FinaleScene;
