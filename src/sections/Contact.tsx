import { AnimatePresence, motion } from "framer-motion";
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Hoop from "../components/contact/Hoop";
import { ContactMessageReward } from "../components/contact/ContactMessage";
import Scoreboard from "../components/contact/Scoreboard";
import { useBasketDetection } from "../hooks/useBasketDetection";
import type { ColliderBoundsHandler } from "../hooks/useColliderBounds";
import { useRangeOpacity } from "../hooks/useWorldFocus";
import { recordBasket } from "../state/runStats";
import { useWorldStore } from "../state/useWorldStore";
import { WORLD_FLOOR_OFFSET } from "../typesConstants";

interface ContactProps {
  centerX: number;
  onBoundsChange?: ColliderBoundsHandler;
}

const POINTS_PER_BASKET = 2;
const ON_FIRE_SCORE = 6;
const BASKET_FLASH_MS = 2600;
/** Time to watch the shot before the camera returns to the contact form. */
const CONTACT_REVEAL_DELAY_MS = 650;

/** What the ticker says between baskets. */
const getRestingMessage = (score: number, showContactForm: boolean): string => {
  if (score >= ON_FIRE_SCORE) return "YOU'RE ON FIRE. LET'S TALK.";
  return showContactForm ? "LET'S TALK." : "TAKE A SHOT";
};

/**
 * The last screen is a basketball court: shoot the ball through the hoop to
 * score on the arena scoreboard, which also holds every contact link. The
 * first basket or the contact button swaps the heading for the contact form.
 */
const Contact: React.FC<ContactProps> = ({
  centerX,
  onBoundsChange,
}) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const openingRef = useRef<HTMLDivElement>(null);
  const flashTimerRef = useRef<number | undefined>(undefined);
  const revealTimerRef = useRef<number | undefined>(undefined);
  const jumpTo = useWorldStore((state) => state.jumpTo);
  const [sectionWidth, setSectionWidth] = useState(0);
  const [score, setScore] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const [openedDirectly, setOpenedDirectly] = useState(false);
  const showContactForm = openedDirectly || score > 0;

  const focusOpenedForm = useCallback((panel: HTMLDivElement | null) => {
    if (openedDirectly) panel?.focus({ preventScroll: true });
  }, [openedDirectly]);

  useLayoutEffect(() => {
    const measureSection = () => {
      if (sectionRef.current) {
        setSectionWidth(sectionRef.current.getBoundingClientRect().width);
      }
    };

    measureSection();
    window.addEventListener("resize", measureSection);
    return () => window.removeEventListener("resize", measureSection);
  }, []);

  useEffect(
    () => () => {
      window.clearTimeout(flashTimerRef.current);
      window.clearTimeout(revealTimerRef.current);
    },
    [],
  );

  // focusX equals the section's left x while it fills the screen
  const isInFocus = useWorldStore(
    (state) =>
      sectionWidth > 0 &&
      Math.abs(state.focusX - centerX) < sectionWidth / 2,
  );

  const isFirstBasketRef = useRef(true);
  const handleBasket = useCallback(
    (isSwish: boolean) => {
      setScore((current) => current + POINTS_PER_BASKET);
      recordBasket();
      setFlash(isSwish ? "NOTHING BUT NET!" : "BUCKET!");
      window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => setFlash(null), BASKET_FLASH_MS);

      // The camera follows the ball to the hoop. Return to center so the
      // form and the court are both visible after the first shot.
      if (isFirstBasketRef.current) {
        isFirstBasketRef.current = false;
        if (!openedDirectly) {
          revealTimerRef.current = window.setTimeout(
            () => jumpTo("contact"),
            CONTACT_REVEAL_DELAY_MS,
          );
        }
      }
    },
    [jumpTo, openedDirectly],
  );

  useBasketDetection(openingRef, isInFocus, handleBasket);

  const opacity = useRangeOpacity(centerX, centerX + sectionWidth - 600);

  return (
    <motion.section
      ref={sectionRef}
      className="contact-section absolute top-0 h-screen min-w-screen"
      data-scored={flash !== null}
      data-unlocked={showContactForm}
      style={{
        left: `${centerX}px`,
        width: "100vw",
      }}
      animate={{ opacity }}
      transition={{
        type: "spring",
        stiffness: 100,
        damping: 20,
        mass: 0.5,
      }}
    >
      <div
        className="contact-side"
        style={{ bottom: `calc(${WORLD_FLOOR_OFFSET}px + 1.5rem)` }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {showContactForm ? (
            <motion.div
              key="contact-form"
              ref={focusOpenedForm}
              tabIndex={-1}
              className="contact-reward-slot"
              initial={openedDirectly ? false : { opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.24 }}
            >
              <ContactMessageReward />
            </motion.div>
          ) : (
            <motion.div
              key="intro"
              className="contact-intro"
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.2 }}
            >
              <h1 className="contact-heading">
                LET&apos;S
                <br />
                TALK.
              </h1>
              <p className="contact-description">
                Have an opportunity, a project worth building, or a basketball
                score to settle?
              </p>
              <button
                type="button"
                className="terminal-button contact-form-open"
                onClick={() => setOpenedDirectly(true)}
              >
                Open contact form
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="contact-court" style={{ bottom: `${WORLD_FLOOR_OFFSET}px` }}>
        {/* Not a collider: arcing shots need to pass over it to reach the rim */}
        <Scoreboard
          visitorScore={score}
          message={flash ?? getRestingMessage(score, showContactForm)}
          isClockRunning={isInFocus}
        />
        <Hoop
          openingRef={openingRef}
          basketKey={score}
          layoutKey={centerX}
          onBoundsChange={onBoundsChange}
        />
      </div>
    </motion.section>
  );
};

// Memoized: the world re-renders when skill blocks spawn, and sections need not
export default React.memo(Contact);
