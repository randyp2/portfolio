import { motion } from "framer-motion";
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Hoop from "../components/contact/Hoop";
import Scoreboard from "../components/contact/Scoreboard";
import { useBasketDetection } from "../hooks/useBasketDetection";
import type { ColliderBoundsHandler } from "../hooks/useColliderBounds";
import { useRangeOpacity } from "../hooks/useWorldFocus";
import { useWorldStore } from "../state/useWorldStore";
import { WORLD_FLOOR_OFFSET } from "../typesConstants";

interface ContactProps {
  centerX: number;
  onBoundsChange?: ColliderBoundsHandler;
}

const POINTS_PER_BASKET = 2;
const ON_FIRE_SCORE = 6;
const BASKET_FLASH_MS = 2600;

/** What the ticker says between baskets. */
const getRestingMessage = (score: number): string => {
  if (score === 0) return "TAKE A SHOT";
  if (score >= ON_FIRE_SCORE) return "YOU'RE ON FIRE. LET'S TALK.";
  return "NICE. NOW EMAIL ME.";
};

/**
 * The last screen is a basketball court: shoot the ball through the hoop to
 * score on the arena scoreboard, which also holds every contact link. The
 * links never depend on scoring.
 */
const Contact: React.FC<ContactProps> = ({
  centerX,
  onBoundsChange,
}) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const openingRef = useRef<HTMLDivElement>(null);
  const flashTimerRef = useRef<number | undefined>(undefined);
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

  useEffect(() => () => window.clearTimeout(flashTimerRef.current), []);

  // focusX equals the section's left x while it fills the screen
  const isInFocus = useWorldStore(
    (state) =>
      sectionWidth > 0 &&
      Math.abs(state.focusX - centerX) < sectionWidth / 2,
  );

  const handleBasket = useCallback((isSwish: boolean) => {
    setScore((current) => current + POINTS_PER_BASKET);
    setFlash(isSwish ? "NOTHING BUT NET!" : "BUCKET!");
    window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setFlash(null), BASKET_FLASH_MS);
  }, []);

  useBasketDetection(openingRef, isInFocus, handleBasket);

  const opacity = useRangeOpacity(centerX, centerX + sectionWidth - 600);

  return (
    <motion.section
      ref={sectionRef}
      className="contact-section absolute top-0 h-screen min-w-screen"
      data-scored={flash !== null}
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
      <div className="contact-intro">
        <h1 className="contact-heading">
          LET&apos;S
          <br />
          TALK.
        </h1>
        <p className="contact-description">
          Have an opportunity, a project worth building, or a basketball score
          to settle? Take a shot.
        </p>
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
