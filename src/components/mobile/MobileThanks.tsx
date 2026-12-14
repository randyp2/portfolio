import { useCallback, useEffect, useRef, useState } from "react";
import FinaleScene from "../thanks/FinaleScene";
import { useFinalePhases } from "../thanks/useFinalePhases";

/** Fraction of the finale that must be on screen for it to start. */
const ACTIVE_THRESHOLD = 0.6;

/**
 * The desktop finale as the last screen of the phone page: credits over Las
 * Vegas, the glitch into Chicago, then the run card. Plays once it is mostly
 * on screen; "Play again" returns to the top with a fresh run.
 */
const MobileThanks: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const [isInView, setIsInView] = useState(false);
  const finale = useFinalePhases(isInView);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { threshold: ACTIVE_THRESHOLD },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const goToStart = useCallback(() => window.scrollTo({ top: 0 }), []);

  return (
    <section
      ref={sectionRef}
      id="thanks"
      className="thanks-section mobile-thanks"
      aria-label="Thanks for playing"
      data-phase={finale.phase}
    >
      <FinaleScene
        finale={finale}
        isActive={isInView}
        floorOffsetPx={0}
        onPlayAgain={goToStart}
      />
    </section>
  );
};

export default MobileThanks;
