import { motion } from "framer-motion";
import React, { useCallback } from "react";
import FinaleScene from "../components/thanks/FinaleScene";
import { useFinalePhases } from "../components/thanks/useFinalePhases";
import { useRangeOpacity } from "../hooks/useWorldFocus";
import { useWorldStore } from "../state/useWorldStore";
import { WORLD_FLOOR_OFFSET } from "../typesConstants";

interface ThanksProps {
  centerX: number;
  viewportWidth: number;
}

/**
 * The finale, played like a film ending: credits roll over a pixel Las Vegas
 * skyline, the screen glitches, and the city rebuilds as Chicago, the next
 * level. Then the arcade end screen shows this visitor's run. Every ball
 * launch here sets off fireworks. "Play again" starts a fresh run from the
 * beginning, back in Las Vegas.
 */
const Thanks: React.FC<ThanksProps> = ({ centerX, viewportWidth }) => {
  const jumpTo = useWorldStore((state) => state.jumpTo);
  const opacity = useRangeOpacity(centerX - 400, centerX + 400);
  // focusX equals the section's left x while it fills the screen, and the
  // camera stops there, so anything past the halfway point is "here"
  const isInFocus = useWorldStore(
    (state) => state.focusX >= centerX - viewportWidth / 2,
  );
  const finale = useFinalePhases(isInFocus);
  const goToStart = useCallback(() => jumpTo("intro"), [jumpTo]);

  return (
    <motion.section
      className="thanks-section absolute top-0 h-screen"
      aria-label="Thanks for playing"
      data-phase={finale.phase}
      style={{ left: `${centerX}px`, width: `${viewportWidth}px` }}
      animate={{ opacity }}
      transition={{ type: "spring", stiffness: 100, damping: 20, mass: 0.5 }}
    >
      <FinaleScene
        finale={finale}
        isActive={isInFocus}
        floorOffsetPx={WORLD_FLOOR_OFFSET}
        onPlayAgain={goToStart}
      />
    </motion.section>
  );
};

// Memoized: the world re-renders when skill blocks spawn, and sections need not
export default React.memo(Thanks);
