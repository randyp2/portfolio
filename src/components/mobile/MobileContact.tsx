import { motion, useReducedMotion } from "framer-motion";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useBasketDetection, type BasketBallSource } from "../../hooks/useBasketDetection";
import { recordBasket } from "../../state/runStats";
import { ContactMessageReward } from "../contact/ContactMessage";
import Hoop from "../contact/Hoop";
import Scoreboard, { ScoreboardLinks } from "../contact/Scoreboard";
import { MOBILE_BALL_SELECTOR, onMobileBallHit } from "./mobileBallShared";

const POINTS_PER_BASKET = 2;
const ON_FIRE_SCORE = 6;
const BASKET_FLASH_MS = 2600;
const CONTACT_REVEAL_DELAY_MS = 450;

const MOBILE_BALL_SOURCE: BasketBallSource = {
  ballSelector: MOBILE_BALL_SELECTOR,
  subscribeToHits: onMobileBallHit,
};

/** What the ticker says between baskets. */
const getRestingMessage = (score: number, showContactForm: boolean): string => {
  if (score >= ON_FIRE_SCORE) return "YOU'RE ON FIRE. LET'S TALK.";
  return showContactForm ? "LET'S TALK." : "FLICK THE BALL";
};

/**
 * The phone court: the same scoreboard and hoop as desktop, sized for a
 * portrait screen. Flick the ball from the dock through the hoop; the first
 * basket or the contact button reveals the form below the court and brings it into view.
 */
const MobileContact: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const openingRef = useRef<HTMLDivElement>(null);
  const rewardRef = useRef<HTMLDivElement>(null);
  const flashTimerRef = useRef<number | undefined>(undefined);
  const reduceMotion = useReducedMotion();
  const [isInView, setIsInView] = useState(false);
  const [score, setScore] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const [openedDirectly, setOpenedDirectly] = useState(false);
  const showContactForm = openedDirectly || score > 0;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => setIsInView(entry.isIntersecting));
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => window.clearTimeout(flashTimerRef.current), []);

  useEffect(() => {
    if (!showContactForm) return;
    if (openedDirectly) {
      rewardRef.current?.focus({ preventScroll: true });
      rewardRef.current?.scrollIntoView({ behavior: "instant", block: "start" });
      return;
    }
    const timer = window.setTimeout(() => {
      rewardRef.current?.scrollIntoView({
        behavior: reduceMotion ? "instant" : "smooth",
        block: "start",
      });
    }, CONTACT_REVEAL_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [showContactForm, openedDirectly, reduceMotion]);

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
      data-unlocked={showContactForm}
    >
      <div className="mobile-court-screen">
        <Scoreboard
          visitorScore={score}
          message={flash ?? getRestingMessage(score, showContactForm)}
          isClockRunning={isInView}
          hideLinks
        />

        <div className="mobile-court">
          <div className="mobile-court-side">
            <h2 className="mobile-contact-heading">
              LET&apos;S
              <br />
              TALK.
            </h2>
            <p className="mobile-contact-description">
              Have an opportunity or a score to settle? {showContactForm && (
                <a href="#contact-reward" className="underline underline-offset-4">
                  Send me a message.
                </a>
              )}
            </p>
            {!showContactForm && (
              <button
                type="button"
                className="terminal-button contact-form-open"
                onClick={() => setOpenedDirectly(true)}
              >
                Open contact form
              </button>
            )}
          </div>
          <Hoop openingRef={openingRef} basketKey={score} />
        </div>
      </div>

      {showContactForm && (
        <motion.div
          ref={rewardRef}
          id="contact-reward"
          tabIndex={-1}
          className="mobile-contact-reward"
          initial={reduceMotion || openedDirectly ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
        >
          <ContactMessageReward />
        </motion.div>
      )}

      <div className="scoreboard mobile-contact-links">
        <ScoreboardLinks />
      </div>
    </section>
  );
};

export default MobileContact;
