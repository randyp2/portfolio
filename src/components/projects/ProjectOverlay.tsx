import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ExternalLink, Github, Play, X } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ShowcaseProject } from "../../content/projects";
import { useWorldStore } from "../../state/useWorldStore";
import ProjectMedia from "./ProjectMedia";
import { getExhibitButtonId, getProjectMediaLayoutId } from "./projectIds";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

interface ProjectOverlayProps {
  projects: readonly ShowcaseProject[];
  slug: string | null;
  /** Animate the media out of its showcase screen (see ProjectRoute). */
  fromScreen: boolean;
  onShow: (slug: string) => void;
  onClose: () => void;
}

/** Media slot: a video embed sits behind a play button so nothing autoplays sound. */
const OverlayMedia: React.FC<{ item: ShowcaseProject }> = ({ item }) => {
  const [isEmbedPlaying, setIsEmbedPlaying] = useState(false);
  const { project } = item;

  if (project.embedUrl && isEmbedPlaying) {
    return (
      <iframe
        className="project-media"
        src={`${project.embedUrl}&autoplay=1`}
        title={`${project.title} video`}
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    );
  }

  return (
    <>
      <ProjectMedia project={project} playback="always" />
      {project.embedUrl && (
        <button
          type="button"
          className="project-overlay-play"
          onClick={() => setIsEmbedPlaying(true)}
        >
          <Play aria-hidden="true" />
          Play video
        </button>
      )}
    </>
  );
};

/**
 * Full-screen project view. Rendered into document.body because the world
 * container is camera-transformed, which would break position: fixed.
 * While open, the ball and world panning are paused via isLightboxOpen.
 */
const ProjectOverlay: React.FC<ProjectOverlayProps> = ({
  projects,
  slug,
  fromScreen,
  onShow,
  onClose,
}) => {
  const setLightboxOpen = useWorldStore((state) => state.setLightboxOpen);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const index = projects.findIndex((item) => item.slug === slug);
  const item = index >= 0 ? projects[index] : null;
  const previous = item ? projects[(index - 1 + projects.length) % projects.length] : null;
  const next = item ? projects[(index + 1) % projects.length] : null;
  const isOpen = item !== null;

  useEffect(() => {
    if (!isOpen) return;
    setLightboxOpen(true);
    closeButtonRef.current?.focus({ preventScroll: true });
    return () => setLightboxOpen(false);
  }, [isOpen, setLightboxOpen]);

  // Return focus to the screen that opened the project once it closes
  const lastSlugRef = useRef(slug);
  useEffect(() => {
    if (slug) {
      lastSlugRef.current = slug;
      return;
    }
    const lastSlug = lastSlugRef.current;
    if (lastSlug) {
      document
        .getElementById(getExhibitButtonId(lastSlug))
        ?.focus({ preventScroll: true });
    }
  }, [slug]);

  useEffect(() => {
    if (!isOpen || !previous || !next) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") onShow(previous.slug);
      if (event.key === "ArrowRight") onShow(next.slug);
      if (event.key === "Tab") trapFocus(event);
    };

    const trapFocus = (event: KeyboardEvent) => {
      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        FOCUSABLE_SELECTOR,
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, next, onClose, onShow, previous]);

  return createPortal(
    <AnimatePresence>
      {item && previous && next && (
        <motion.div
          className="project-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-overlay-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="project-overlay-backdrop" onClick={onClose} />

          <div ref={panelRef} className="project-overlay-panel">
            <button
              ref={closeButtonRef}
              type="button"
              className="project-overlay-close"
              onClick={onClose}
            >
              Close
              <X aria-hidden="true" />
            </button>

            <motion.div
              key={`media-${item.slug}`}
              layoutId={fromScreen ? getProjectMediaLayoutId(item.slug) : undefined}
              className="project-overlay-media project-media-frame"
              initial={fromScreen ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 30 }}
            >
              <OverlayMedia item={item} />
            </motion.div>

            <motion.div
              key={`body-${item.slug}`}
              className="project-overlay-body"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: fromScreen ? 0.18 : 0.05, duration: 0.3 }}
            >
              <h2 id="project-overlay-title" className="project-overlay-title">
                {item.project.title}
              </h2>
              {item.project.status !== "Finished" && (
                <p className="project-overlay-status">{item.project.status}</p>
              )}
              <p className="project-overlay-details">{item.project.details}</p>
              <p className="project-overlay-stack">
                Built with {item.project.tags.join(", ")}
              </p>
              <div className="project-overlay-links">
                {item.project.links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {link.href.includes("github.com") ? (
                      <Github aria-hidden="true" />
                    ) : (
                      <ExternalLink aria-hidden="true" />
                    )}
                    {link.label}
                  </a>
                ))}
              </div>
            </motion.div>

            <nav className="project-overlay-nav" aria-label="Other projects">
              <button type="button" onClick={() => onShow(previous.slug)}>
                <ChevronLeft aria-hidden="true" />
                <span>
                  <span className="project-overlay-nav-hint">Previous</span>
                  {previous.project.title}
                </span>
              </button>
              <button type="button" onClick={() => onShow(next.slug)}>
                <span>
                  <span className="project-overlay-nav-hint">Next</span>
                  {next.project.title}
                </span>
                <ChevronRight aria-hidden="true" />
              </button>
            </nav>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default ProjectOverlay;
