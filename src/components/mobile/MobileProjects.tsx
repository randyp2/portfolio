import { motion } from "framer-motion";
import { SHOWCASE_PROJECTS, type ProjectStatus } from "../../content/projects";
import { useProjectRoute } from "../../hooks/useProjectRoute";
import ProjectArticle from "../projects/ProjectArticle";
import { getExhibitButtonId, getProjectMediaLayoutId } from "../projects/projectIds";
import ProjectMedia from "../projects/ProjectMedia";
import "../projects/projects.css";

const SHOWCASE_SLUGS: ReadonlySet<string> = new Set(
  SHOWCASE_PROJECTS.map(({ slug }) => slug),
);

/** Statuses worth calling out; "Finished" is the unremarkable default. */
const NOTABLE_STATUSES: ReadonlySet<ProjectStatus> = new Set([
  "1st Place",
  "In Development",
]);

/**
 * The desktop showcase, stacked: each project is a screen playing its
 * preview over a caption. Tapping one expands it into the same case-study
 * article as desktop, with the screen morphing into the article's hero.
 * Every screen is a collider for the mobile ball.
 */
const MobileProjects: React.FC = () => {
  const { route, open, show, close } = useProjectRoute(SHOWCASE_SLUGS);

  return (
    <section id="projects" className="mobile-projects">
      <h2 className="projects-showcase-heading">Projects</h2>

      <ol className="mobile-project-list">
        {SHOWCASE_PROJECTS.map(({ project, slug }) => (
          <li key={slug}>
            <button
              id={getExhibitButtonId(slug)}
              type="button"
              className="mobile-project"
              onClick={() => open(slug)}
              aria-label={`Open ${project.title}`}
            >
              {/* A sensor: a full-width screen would be a shelf the ball can never fall past */}
              <span
                className="mobile-project-screen"
                data-collider-id={`Project-${slug}`}
                data-collider-sensor=""
              >
                {route.slug === slug ? null : (
                  <motion.span
                    layoutId={getProjectMediaLayoutId(slug)}
                    className="project-media-frame"
                  >
                    <ProjectMedia project={project} playback="visible" />
                  </motion.span>
                )}
              </span>
              <span className="mobile-project-caption">
                <span className="project-exhibit-title">{project.title}</span>
                {NOTABLE_STATUSES.has(project.status) && (
                  <span className="project-exhibit-status">{project.status}</span>
                )}
                <span className="project-exhibit-description">{project.description}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      <ProjectArticle
        projects={SHOWCASE_PROJECTS}
        slug={route.slug}
        fromScreen={route.fromScreen}
        onShow={show}
        onClose={close}
      />
    </section>
  );
};

export default MobileProjects;
