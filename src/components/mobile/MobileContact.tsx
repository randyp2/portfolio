import { AnimatePresence, motion } from "framer-motion";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useBasketDetection, type BasketBallSource } from "../../hooks/useBasketDetection";
import { recordBasket } from "../../state/runStats";
import Hoop from "../contact/Hoop";
import ResumeReward from "../contact/ResumeReward";
import Scoreboard, { ScoreboardLinks } from "../contact/Scoreboard";
import { MOBILE_BALL_SELECTOR, onMobileBallHit } from "./mobileBallShared";

const POINTS_PER_BASKET = 2;
const ON_FIRE_SCORE = 6;
const BASKET_FLASH_MS = 2600;

const MOBILE_BALL_SOURCE: BasketBallSource = {
  ballSelector: MOBILE_BALL_SELECTOR,
  subscribeToHits: onMobileBallHit,
};

/** What the ticker says between baskets. */
const getRestingMessage = (score: number): string => {
  if (score === 0) return "FLICK THE BALL";
  if (score >= ON_FIRE_SCORE) return "YOU'RE ON FIRE. LET'S TALK.";
  return "RESUME UNLOCKED";
};

/**
 * The phone court: the same scoreboard and hoop as desktop, sized for a
 * portrait screen. Flick the ball from the dock through the hoop; the first
 * basket swaps the heading for the resume. The links sit below the court so
 * the score and hoop share one screen. Links never depend on scoring.
 */
const MobileContact: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const openingRef = useRef<HTMLDivElement>(null);
  const flashTimerRef = useRef<number | undefined>(undefined);
  const [isInView, setIsInView] = useState(false);
  const [score, setScore] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => setIsInView(entry.isIntersecting));
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => window.clearTimeout(flashTimerRef.current), []);

  // Warm the PDF renderer on arrival so the first basket's reveal never stalls
  useEffect(() => {
    if (isInView) void import("../ResumePdfDocument");
  }, [isInView]);

  const handleBasket = useCallback((isSwish: boolean) => {
    setScore((current) => current + POINTS_PER_BASKET);
    recordBasket();
    setFlash(isSwish ? "NOTHING BUT NET!" : "BUCKET!");
    window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setFlash(null), BASKET_FLASH_MS);
  }, []);

  useBasketDetection(openingRef, isInView, handleBasket, MOBILE_BALL_SOURCE);

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="mobile-contact-section contact-section"
      data-scored={flash !== null}
      data-unlocked={score > 0}
    >
      <div className="mobile-court-screen">
        <Scoreboard
          visitorScore={score}
          message={flash ?? getRestingMessage(score)}
          isClockRunning={isInView}
          hideLinks
        />

        <div className="mobile-court">
          <div className="mobile-court-side">
            <AnimatePresence mode="wait" initial={false}>
              {score === 0 ? (
                <motion.div
                  key="intro"
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.2 }}
                >
                  <h2 className="mobile-contact-heading">
                    LET&apos;S
                    <br />
                    TALK.
                  </h2>
                  <p className="mobile-contact-description">
                    Have an opportunity, or a score to settle? Sink one to unlock
                    my resume.
                  </p>
                </motion.div>
              ) : (
                <ResumeReward key="resume" layoutKey={0} />
              )}
            </AnimatePresence>
          </div>
          <Hoop openingRef={openingRef} basketKey={score} />
        </div>
      </div>

      <div className="scoreboard mobile-contact-links">
        <ScoreboardLinks />
      </div>
    </section>
  );
};

export default MobileContact;
