/** Shared layoutId that lets a project's media animate between screen and overlay. */
export const getProjectMediaLayoutId = (slug: string): string =>
  `project-media-${slug}`;

/** DOM id of a showcase screen's button, used to restore focus on close. */
export const getExhibitButtonId = (slug: string): string =>
  `project-exhibit-${slug}`;
