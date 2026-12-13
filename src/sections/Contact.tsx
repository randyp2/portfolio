import { AnimatePresence, motion } from "framer-motion";
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Hoop from "../components/contact/Hoop";
import ResumeReward from "../components/contact/ResumeReward";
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
/** Time to watch the swish before the ball returns to center to show the resume. */
const RESUME_REVEAL_DELAY_MS = 650;

/** What the ticker says between baskets. */
const getRestingMessage = (score: number): string => {
  if (score === 0) return "TAKE A SHOT";
  if (score >= ON_FIRE_SCORE) return "YOU'RE ON FIRE. LET'S TALK.";
  return "RESUME UNLOCKED";
};

/**
 * The last screen is a basketball court: shoot the ball through the hoop to
 * score on the arena scoreboard, which also holds every contact link. The
 * first basket swaps the heading for the resume. The links never depend on
 * scoring.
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

      // The camera has followed the ball to the hoop, so the resume would
      // print off screen. Jump the ball back to the court's center, as the
      // navbar does; the camera follows it and the whole court comes into
      // view, ready for the next shot.
      if (isFirstBasketRef.current) {
        isFirstBasketRef.current = false;
        revealTimerRef.current = window.setTimeout(
          () => jumpTo("contact"),
          RESUME_REVEAL_DELAY_MS,
        );
      }
    },
    [jumpTo],
  );

  useBasketDetection(openingRef, isInFocus, handleBasket);

  // Warm the PDF renderer on arrival so the first basket's reveal never stalls
  useEffect(() => {
    if (isInFocus) void import("../components/ResumePdfDocument");
  }, [isInFocus]);

  const opacity = useRangeOpacity(centerX, centerX + sectionWidth - 600);

  return (
    <motion.section
      ref={sectionRef}
      className="contact-section absolute top-0 h-screen min-w-screen"
      data-scored={flash !== null}
      data-unlocked={score > 0}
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
          {score === 0 ? (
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
                score to settle? Take a shot.
              </p>
            </motion.div>
          ) : (
            <ResumeReward
              key="resume"
              layoutKey={centerX}
              onBoundsChange={onBoundsChange}
            />
          )}
        </AnimatePresence>
      </div>

      <div className="contact-court" style={{ bottom: `${WORLD_FLOOR_OFFSET}px` }}>
        {/* Not a collider: arcing shots need to pass over it to reach the rim */}
        <Scoreboard
          visitorScore={score}
          message={flash ?? getRestingMessage(score)}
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

export default Contact;
