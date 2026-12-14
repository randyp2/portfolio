import { motion } from "framer-motion";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRangeOpacity } from "../hooks/useWorldFocus";
import type { SimplePhysics } from "../physics/SimplePhysics";
import { ChevronRight } from "lucide-react";
import { getSkillBlockSize, type SkillBlockSize } from "../content/skills";
import { SkillRoster } from "../components/SkillRoster";

/** Block side length per tier: the main skill is largest, starters are big. */
const BLOCK_SIDES: Readonly<Record<SkillBlockSize, number>> = {
  main: 128,
  starting: 100,
  rotation: 74,
};
/**
 * Every block shares one mass. Block stacks collide elastically, so a light
 * block resting on a heavy one gets launched off it.
 */
const BLOCK_MASS = 4;
/** Rotation and starter blocks vary by up to this much, so the pile looks dropped. */
const BLOCK_JITTER_PX = 10;
const SPAWN_COLUMN_OFFSET_PX = 75;
/**
 * A navbar jump drops the ball 100px left of `centerX`, so the pile spawns
 * right of center: a block landing on the ball flings the whole pile.
 */
const SPAWN_CENTER_SHIFT_PX = 70;
const SPAWN_ROW_GAP_PX = 150;

interface SkillColumnProps {
  centerX: number;
  title: string;
  skills: readonly string[];
  physics: SimplePhysics | null;
  onSpawn: () => void;
  showArrow?: boolean;
}

const SkillColumn: React.FC<SkillColumnProps> = ({
  centerX,
  title,
  skills,
  physics,
  onSpawn,
  showArrow = true,
}) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [sectionWidth, setSectionWidth] = useState<number>(0);
  const [hasSpawned, setHasSpawned] = useState(false);

  useLayoutEffect(() => {
    const handleResize = () => {
      if (sectionRef.current) {
        const rect = sectionRef.current.getBoundingClientRect();
        setSectionWidth(rect.width);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const opacity = useRangeOpacity(centerX, centerX + sectionWidth - 600);
  const scale: number = 0.96 + 0.04 * opacity;

  // Spawn blocks when opacity > 0.5 and physics is ready
  useEffect(() => {
    if (opacity > 0.5 && !hasSpawned && physics) {
      // Two spawn columns, strongest skills dropping first
      skills.forEach((skill, index) => {
        const size = getSkillBlockSize(skill);
        const side = BLOCK_SIDES[size];
        const jitter = size === "main" ? 0 : Math.random() * BLOCK_JITTER_PX;
        const columnOffset = index % 2 === 0 ? -SPAWN_COLUMN_OFFSET_PX : SPAWN_COLUMN_OFFSET_PX;
        const row = Math.floor(index / 2);

        physics.addBlock(
          `skill-${skill}`,
          centerX + SPAWN_CENTER_SHIFT_PX + columnOffset,
          -200 - row * SPAWN_ROW_GAP_PX,
          side + jitter,
          side + jitter,
          BLOCK_MASS,
          skill, // Label for icon
        );
      });
      setHasSpawned(true);
      onSpawn();
    }
  }, [opacity, hasSpawned, physics, skills, centerX, onSpawn]);

  return (
    <motion.div
      ref={sectionRef}
      className="min-w-screen h-screen flex flex-col justify-center items-center absolute top-0 p-10"
      style={{
        left: `${centerX}px`,
        width: "auto",
        maxWidth: "none",
      }}
      animate={{
        opacity,
        scale,
      }}
      transition={{
        type: "spring",
        stiffness: 100,
        damping: 20,
        mass: 0.5,
      }}
    >
      {/* Title */}
      <motion.span
        className="skill-column-title"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
      >
        {title}
      </motion.span>

      <SkillRoster title={title} skills={skills} />

      {/* Navigation arrow - keep going indicator */}
      {showArrow && (
        <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-24 flex flex-col items-center gap-2">
          <motion.div
            animate={{ x: [0, 10, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            style={{
              filter: "drop-shadow(0 0 15px var(--terminal-line-strong))",
            }}
          >
            <ChevronRight className="h-16 w-16 text-[var(--terminal-green)]" strokeWidth={1.5} />
          </motion.div>
          <span
            className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--terminal-muted)]"
            style={{
              textShadow: "0 0 10px var(--terminal-glow)",
            }}
          >
            next process
          </span>
        </div>
      )}
    </motion.div>
  );
};

// Memoized: the world re-renders when skill blocks spawn, and sections need not
export default React.memo(SkillColumn);
