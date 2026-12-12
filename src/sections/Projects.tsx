import { motion } from "framer-motion";
import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import {
  useColliderBounds,
  type ColliderBoundsHandler,
} from "../hooks/useColliderBounds";
import { useRangeOpacity } from "../hooks/useWorldFocus";
import { useWorldStore } from "../state/useWorldStore";
import { AnimatedFolder } from "../components/ui/3d-folder";
import {
  LEARNING_PROJECTS,
  PERSONAL_PROJECTS,
  WORK_PROJECTS,
} from "../content/projects";
import { ChevronRight } from "lucide-react";

interface ProjectsProps {
  centerX: number;
  onBoundsChange?: ColliderBoundsHandler;
}

/** Hit sequence for one collider; undefined until that collider is struck. */
const useColliderHitSequence = (title: string): number | undefined =>
  useWorldStore((state) =>
    state.lastColliderHit?.title === title
      ? state.lastColliderHit.sequence
      : undefined,
  );

const Projects: React.FC<ProjectsProps> = ({
  centerX,
  onBoundsChange,
}) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [sectionWidth, setSectionWidth] = useState<number>(0);

  // Refs and state for each folder
  const folder1Ref = useRef<HTMLDivElement>(null);
  const folder2Ref = useRef<HTMLDivElement>(null);
  const folder3Ref = useRef<HTMLDivElement>(null);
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

  // Folder bounds feed the physics colliders the ball bounces off
  const measurePersonal = useColliderBounds(
    folder1Ref,
    "Projects-Personal",
    onBoundsChange,
    centerX,
  );
  const measureWork = useColliderBounds(
    folder2Ref,
    "Projects-Work",
    onBoundsChange,
    centerX,
  );
  const measureLearning = useColliderBounds(
    folder3Ref,
    "Projects-Learning",
    onBoundsChange,
    centerX,
  );
  // The section's fade scale moves the folders, so re-measure once it settles
  const measureFolders = useCallback(() => {
    measurePersonal();
    measureWork();
    measureLearning();
  }, [measurePersonal, measureWork, measureLearning]);

  const personalHit = useColliderHitSequence("Projects-Personal");
  const workHit = useColliderHitSequence("Projects-Work");
  const learningHit = useColliderHitSequence("Projects-Learning");

  const opacity = useRangeOpacity(centerX, centerX + sectionWidth - 1200);
  const scale: number = 0.96 + 0.04 * opacity;

  return (
    <motion.div
      ref={sectionRef}
      className="min-w-screen h-screen flex flex-row justify-center items-center gap-48 absolute top-0 p-10"
      style={{
        left: `${centerX}px`,
        width: "auto",
        maxWidth: "none",
        paddingBottom: "120px",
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
      onAnimationComplete={measureFolders}
    >
      <AnimatedFolder
        ref={folder1Ref}
        title="Personal"
        collisionTrigger={personalHit}
        projects={PERSONAL_PROJECTS}
      />

      <AnimatedFolder
        ref={folder2Ref}
        title="Work"
        collisionTrigger={workHit}
        projects={WORK_PROJECTS}
      />

      <AnimatedFolder
        ref={folder3Ref}
        title="Learning"
        collisionTrigger={learningHit}
        projects={LEARNING_PROJECTS}
      />

      {/* Navigation arrow - keep going indicator */}
      <div className="flex flex-col items-center gap-2 ml-16">
        <motion.div
          animate={{ x: [0, 10, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          style={{
            filter: "drop-shadow(0 0 15px rgba(46, 212, 101, 0.55))",
          }}
        >
          <ChevronRight className="h-20 w-20 text-[var(--terminal-green)]" strokeWidth={1.5} />
        </motion.div>
        <span
          className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--terminal-muted)]"
          style={{
            textShadow: "0 0 10px rgba(46, 212, 101, 0.35)",
          }}
        >
          continue
        </span>
      </div>
    </motion.div>
  );
};

export default Projects;
