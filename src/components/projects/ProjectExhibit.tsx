import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import React, { useEffect, useRef } from "react";
import type { ProjectStatus } from "../../content/projects";
import {
  useColliderBounds,
  type ColliderBoundsHandler,
} from "../../hooks/useColliderBounds";
import { useWorldStore } from "../../state/useWorldStore";
import { WORLD_FLOOR_OFFSET } from "../../typesConstants";
import { getExhibitButtonId, getProjectMediaLayoutId } from "./projectIds";
import ProjectMedia from "./ProjectMedia";
import type { ExhibitLayout } from "./projectsLayout";

/** Statuses worth calling out; "Finished" is the unremarkable default. */
const NOTABLE_STATUSES: ReadonlySet<ProjectStatus> = new Set([
  "1st Place",
  "In Development",
]);

interface ProjectExhibitProps {
  exhibit: ExhibitLayout;
  /** The overlay owns this project's media while it is open. */
  isOpen: boolean;
  /** Changes when the section moves, so the collider re-measures. */
  layoutKey: number;
  onBoundsChange?: ColliderBoundsHandler;
  onOpen: (slug: string) => void;
}

/**
 * One project standing on the world floor: a screen playing its preview,
 * a caption, and a stand. The screen is a physics collider and wobbles on
 * a ball hit; clicking anywhere on it opens the project overlay.
 */
const ProjectExhibit: React.FC<ProjectExhibitProps> = ({
  exhibit,
  isOpen,
  layoutKey,
  onBoundsChange,
  onOpen,
}) => {
  const { item, left, width, screenHeight, standHeight } = exhibit;
  const { project, slug, isFeatured } = item;
  const colliderTitle = `Project-${slug}`;
  const screenRef = useRef<HTMLDivElement>(null);
  const wobble = useAnimationControls();
  const shouldReduceMotion = useReducedMotion();
  const hitSequence = useWorldStore((state) =>
    state.lastColliderHit?.title === colliderTitle
      ? state.lastColliderHit.sequence
      : undefined,
  );

  useColliderBounds(screenRef, colliderTitle, onBoundsChange, layoutKey);

  useEffect(() => {
    if (hitSequence === undefined || shouldReduceMotion) return;
    void wobble.start({
      rotate: [0, -2.4, 1.8, -0.9, 0],
      transition: { duration: 0.55, ease: "easeOut" },
    });
  }, [hitSequence, shouldReduceMotion, wobble]);

  return (
    <article
      className="project-exhibit"
      data-featured={isFeatured}
      style={{
        left: `${left}px`,
        bottom: `${WORLD_FLOOR_OFFSET}px`,
        width: `${width}px`,
      }}
    >
      <button
        id={getExhibitButtonId(slug)}
        type="button"
        className="project-exhibit-button"
        onClick={() => onOpen(slug)}
        aria-label={`Open ${project.title}`}
      >
        <motion.div
          ref={screenRef}
          className="project-exhibit-screen"
          style={{ height: `${screenHeight}px` }}
          animate={wobble}
        >
          {isOpen ? null : (
            <motion.div
              layoutId={getProjectMediaLayoutId(slug)}
              className="project-media-frame"
            >
              <ProjectMedia project={project} playback="visible" />
            </motion.div>
          )}
        </motion.div>

        <span className="project-exhibit-caption">
          <span className="project-exhibit-title">{project.title}</span>
          {NOTABLE_STATUSES.has(project.status) && (
            <span className="project-exhibit-status">{project.status}</span>
          )}
          <span className="project-exhibit-description">
            {project.description}
          </span>
        </span>
      </button>

      <span
        className="project-exhibit-stand"
        style={{ height: `${standHeight}px` }}
        aria-hidden="true"
      />
    </article>
  );
};

// Memoized: the showcase re-renders as it fades, and each screen's shared
// layout element would otherwise be re-measured by framer-motion every time
export default React.memo(ProjectExhibit);
