import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Github,
  Play,
} from "lucide-react";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatPostDate, getProjectPost } from "../../content/projectPosts";
import type { ShowcaseProject } from "../../content/projects";
import { useWorldStore } from "../../state/useWorldStore";
import ArticleBall from "./ArticleBall";
import ArticleBlock from "./ArticleBlock";
import ProjectMedia from "./ProjectMedia";
import { getExhibitButtonId, getProjectMediaLayoutId } from "./projectIds";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';
/** Past this fraction of the hero scrolled away, closing fades instead of morphing back. */
const HERO_DETACH_RATIO = 0.6;

interface ProjectArticleProps {
  projects: readonly ShowcaseProject[];
  slug: string | null;
  /** Animate the hero out of its showcase screen (see ProjectRoute). */
  fromScreen: boolean;
  onShow: (slug: string) => void;
  onClose: () => void;
}

/** Hero media; a video embed waits behind a play button so nothing autoplays sound. */
const ArticleHero: React.FC<{ item: ShowcaseProject }> = ({ item }) => {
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
          className="project-article-play"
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
 * Full-screen, scrollable project write-up. Rendered into document.body
 * because the world container is camera-transformed, which would break
 * position: fixed. While open, the ball and world panning are paused via
 * isLightboxOpen; the world stays mounted underneath.
 */
const ProjectArticle: React.FC<ProjectArticleProps> = ({
  projects,
  slug,
  fromScreen,
  onShow,
  onClose,
}) => {
  const setLightboxOpen = useWorldStore((state) => state.setLightboxOpen);
  const scrollRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const backButtonRef = useRef<HTMLButtonElement>(null);
  const [isHeroDetached, setIsHeroDetached] = useState(false);
  const index = projects.findIndex((item) => item.slug === slug);
  const item = index >= 0 ? projects[index] : null;
  const previous = item ? projects[(index - 1 + projects.length) % projects.length] : null;
  const next = item ? projects[(index + 1) % projects.length] : null;
  const isOpen = item !== null;
  const post = item ? getProjectPost(item.project.id) : null;

  useEffect(() => {
    if (!isOpen) return;
    setLightboxOpen(true);
    backButtonRef.current?.focus({ preventScroll: true });
    return () => setLightboxOpen(false);
  }, [isOpen, setLightboxOpen]);

  // Each project starts at the top, with the hero attached again
  useLayoutEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    setIsHeroDetached(false);
  }, [slug]);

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

    const trapFocus = (event: KeyboardEvent) => {
      const focusable = scrollRef.current?.querySelectorAll<HTMLElement>(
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

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") onShow(previous.slug);
      if (event.key === "ArrowRight") onShow(next.slug);
      if (event.key === "Tab") trapFocus(event);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, next, onClose, onShow, previous]);

  /**
   * Once the hero is mostly scrolled away, morphing it back into its screen
   * on close would swoop in from off screen, so it detaches and just fades.
   */
  const handleScroll = () => {
    const hero = heroRef.current;
    const scroller = scrollRef.current;
    if (!hero || !scroller) return;
    const isFar = scroller.scrollTop > hero.offsetHeight * HERO_DETACH_RATIO;
    if (isFar !== isHeroDetached) setIsHeroDetached(isFar);
  };

  const hasSharedHero = fromScreen && !isHeroDetached;


  return createPortal(
    <AnimatePresence>
      {item && post && previous && next && (
        <motion.div
          className="project-article"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-article-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div
            ref={scrollRef}
            className="project-article-scroll"
            onScroll={handleScroll}
          >
            <div className="project-article-bar">
              <button
                ref={backButtonRef}
                type="button"
                className="project-article-back"
                onClick={onClose}
              >
                <ArrowLeft aria-hidden="true" />
                Back to world
              </button>
              <kbd className="project-article-hint">Esc</kbd>
            </div>

            <article className="project-article-page">
              {/* Remounts when detaching so the shared layout link is dropped */}
              <motion.div
                key={`hero-${item.slug}-${hasSharedHero}`}
                ref={heroRef}
                data-article-collider
                layoutId={hasSharedHero ? getProjectMediaLayoutId(item.slug) : undefined}
                className="project-article-hero project-media-frame"
                initial={fromScreen ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 30 }}
              >
                <ArticleHero item={item} />
              </motion.div>

              <motion.div
                key={`content-${item.slug}`}
                className="project-article-content"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: fromScreen ? 0.18 : 0.05, duration: 0.3 }}
              >
                <header className="project-article-header">
                  <h2
                    id="project-article-title"
                    className="project-article-title"
                    data-article-collider
                  >
                    {item.project.title}
                  </h2>
                  <p className="project-article-meta">
                    {item.project.status !== "Finished" && (
                      <span className="project-article-status">
                        {item.project.status}
                      </span>
                    )}
                    {post.date && (
                      <time>{formatPostDate(post.date)}</time>
                    )}
                    <span>Built with {item.project.tags.join(", ")}</span>
                  </p>
                  <div className="project-article-links">
                    {item.project.links.map((link) => (
                      <a
                        key={link.href}
                        data-article-collider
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
                </header>

                <p className="project-article-lead">{item.project.details}</p>

                {post.body.map((block, blockIndex) => (
                  <ArticleBlock key={blockIndex} block={block} />
                ))}
              </motion.div>
            </article>

            <nav className="project-article-nav" aria-label="Other projects">
              <button
                type="button"
                data-article-collider
                onClick={() => onShow(previous.slug)}
              >
                <ChevronLeft aria-hidden="true" />
                <span>
                  <span className="project-article-nav-hint">Previous</span>
                  {previous.project.title}
                </span>
              </button>
              <button
                type="button"
                data-article-collider
                onClick={() => onShow(next.slug)}
              >
                <span>
                  <span className="project-article-nav-hint">Next</span>
                  {next.project.title}
                </span>
                <ChevronRight aria-hidden="true" />
              </button>
            </nav>
          </div>

          <ArticleBall scrollRef={scrollRef} contentKey={item.slug} />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default ProjectArticle;
