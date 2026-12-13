import { useCallback, useEffect, useRef, useState } from "react";

const HASH_PREFIX = "#/projects/";

export interface ProjectRoute {
  /** Open project, or null when the overlay is closed. */
  slug: string | null;
  /**
   * True when the project was opened from its showcase screen, so the media
   * can animate out of that screen. Deep links and prev/next just fade.
   */
  fromScreen: boolean;
}

export interface ProjectRouteControls {
  route: ProjectRoute;
  /** Opens a project from its screen and adds a history entry. */
  open: (slug: string) => void;
  /** Switches the open project without adding history (prev/next). */
  show: (slug: string) => void;
  close: () => void;
}

const readSlug = (validSlugs: ReadonlySet<string>): string | null => {
  const { hash } = window.location;
  if (!hash.startsWith(HASH_PREFIX)) return null;
  const slug = decodeURIComponent(hash.slice(HASH_PREFIX.length));
  return validSlugs.has(slug) ? slug : null;
};

const clearHash = (): void => {
  const { pathname, search } = window.location;
  window.history.replaceState(window.history.state, "", pathname + search);
};

/**
 * Keeps the open project in the URL hash (`#/projects/<slug>`) so projects
 * are shareable and the browser Back button closes the overlay.
 */
export function useProjectRoute(
  validSlugs: ReadonlySet<string>,
): ProjectRouteControls {
  const [route, setRoute] = useState<ProjectRoute>(() => ({
    slug: readSlug(validSlugs),
    fromScreen: false,
  }));
  // Whether the current entry was pushed by open(), so close() can go back
  const pushedEntryRef = useRef(false);

  useEffect(() => {
    const handlePopState = () => {
      pushedEntryRef.current = false;
      setRoute((current) => ({ ...current, slug: readSlug(validSlugs) }));
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [validSlugs]);

  const open = useCallback((slug: string) => {
    window.history.pushState(window.history.state, "", HASH_PREFIX + slug);
    pushedEntryRef.current = true;
    setRoute({ slug, fromScreen: true });
  }, []);

  const show = useCallback((slug: string) => {
    window.history.replaceState(window.history.state, "", HASH_PREFIX + slug);
    setRoute({ slug, fromScreen: false });
  }, []);

  const close = useCallback(() => {
    if (pushedEntryRef.current) {
      // popstate clears the route once the browser has gone back
      pushedEntryRef.current = false;
      window.history.back();
      return;
    }
    clearHash();
    setRoute((current) => ({ ...current, slug: null }));
  }, []);

  return { route, open, show, close };
}
