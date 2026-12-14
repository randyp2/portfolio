import { motion } from "framer-motion";
import React, { useMemo } from "react";
import ProjectExhibit from "../components/projects/ProjectExhibit";
import ProjectArticle from "../components/projects/ProjectArticle";
import { getProjectsLayout } from "../components/projects/projectsLayout";
import "../components/projects/projects.css";
import { SHOWCASE_PROJECTS } from "../content/projects";
import type { ColliderBoundsHandler } from "../hooks/useColliderBounds";
import { useProjectRoute } from "../hooks/useProjectRoute";
import { useRangeOpacity } from "../hooks/useWorldFocus";

interface ProjectsProps {
  centerX: number;
  viewportWidth: number;
  viewportHeight: number;
  onBoundsChange?: ColliderBoundsHandler;
}

const SHOWCASE_SLUGS: ReadonlySet<string> = new Set(
  SHOWCASE_PROJECTS.map(({ slug }) => slug),
);

/**
 * Desktop projects showcase: every project stands on the world floor as a
 * screen, visible without any interaction. Clicking a screen expands it
 * into a full-screen article; the open project lives in the URL hash.
 */
const Projects: React.FC<ProjectsProps> = ({
  centerX,
  viewportWidth,
  viewportHeight,
  onBoundsChange,
}) => {
  const layout = useMemo(
    () => getProjectsLayout(viewportWidth, viewportHeight),
    [viewportWidth, viewportHeight],
  );
  const { route, open, show, close } = useProjectRoute(SHOWCASE_SLUGS);

  // Fully visible while any part of the strip fills the view
  const halfViewport = viewportWidth / 2;
  const opacity = useRangeOpacity(
    centerX - halfViewport,
    centerX + layout.width - halfViewport,
  );

  return (
    <>
      <motion.section
        className="projects-showcase"
        aria-label="Projects"
        style={{ left: `${centerX}px`, width: `${layout.width}px` }}
        animate={{ opacity }}
        transition={{ type: "spring", stiffness: 100, damping: 20, mass: 0.5 }}
      >
        <h2 className="projects-showcase-heading">Projects</h2>
        {layout.exhibits.map((exhibit) => (
          <ProjectExhibit
            key={exhibit.item.slug}
            exhibit={exhibit}
            isOpen={route.slug === exhibit.item.slug}
            layoutKey={centerX + viewportHeight}
            onBoundsChange={onBoundsChange}
            onOpen={open}
          />
        ))}
      </motion.section>

      <ProjectArticle
        projects={SHOWCASE_PROJECTS}
        slug={route.slug}
        fromScreen={route.fromScreen}
        onShow={show}
        onClose={close}
      />
    </>
  );
};

// Memoized: the world re-renders when skill blocks spawn, and sections need not
export default React.memo(Projects);
