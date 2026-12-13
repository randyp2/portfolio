import {
  SHOWCASE_PROJECTS,
  type ShowcaseProject,
} from "../../content/projects";

/** Screen aspect ratio (height / width); matches the 16:9 preview media. */
const SCREEN_ASPECT = 9 / 16;
const LEAD_IN_RATIO = 0.14;
const GAP_RATIO = 0.06;
const TAIL_RATIO = 0.2;

interface ExhibitSize {
  widthRatio: number;
  /** Caps screen height so short viewports keep room for caption and stand. */
  maxHeightRatio: number;
  standRatio: number;
}

// Featured screens are larger and sit lower, so the top line varies
const FEATURED_SIZE: ExhibitSize = {
  widthRatio: 0.32,
  maxHeightRatio: 0.36,
  standRatio: 0.06,
};
const STANDARD_SIZE: ExhibitSize = {
  widthRatio: 0.21,
  maxHeightRatio: 0.26,
  standRatio: 0.11,
};

export interface ExhibitLayout {
  item: ShowcaseProject;
  /** Offset from the section's left edge, in px. */
  left: number;
  width: number;
  screenHeight: number;
  standHeight: number;
}

export interface ProjectsLayout {
  exhibits: readonly ExhibitLayout[];
  /** Total world width the section occupies, including lead-in and tail. */
  width: number;
}

/**
 * Lays the showcase out as screens standing along the world floor.
 * Pure function of the viewport so WorldCanvas can reserve the same width.
 */
export const getProjectsLayout = (
  viewportWidth: number,
  viewportHeight: number,
): ProjectsLayout => {
  const gap = viewportWidth * GAP_RATIO;
  let x = viewportWidth * LEAD_IN_RATIO;

  const exhibits = SHOWCASE_PROJECTS.map((item): ExhibitLayout => {
    const size = item.isFeatured ? FEATURED_SIZE : STANDARD_SIZE;
    const width = Math.round(
      Math.min(
        viewportWidth * size.widthRatio,
        (viewportHeight * size.maxHeightRatio) / SCREEN_ASPECT,
      ),
    );
    const exhibit: ExhibitLayout = {
      item,
      left: Math.round(x),
      width,
      screenHeight: Math.round(width * SCREEN_ASPECT),
      standHeight: Math.round(viewportHeight * size.standRatio),
    };
    x += width + gap;
    return exhibit;
  });

  return {
    exhibits,
    width: Math.round(x - gap + viewportWidth * TAIL_RATIO),
  };
};
