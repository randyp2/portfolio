import React, { useEffect, useRef } from "react";
import { useWorldStore } from "../state/useWorldStore";
import {
  isExperienceSectionId,
  SECTION_ORDER,
  type SectionId,
} from "../typesConstants";

/** Clickable ticks on the rail, one per top-level stop. */
const RAIL_TICKS: readonly { id: SectionId; label: string }[] = [
  { id: "about", label: "about" },
  { id: "experience", label: "experience" },
  { id: "projects", label: "projects" },
  { id: "languages", label: "skills" },
  { id: "contact", label: "contact" },
];

const SECTIONS_LAST_FIRST: readonly SectionId[] = [...SECTION_ORDER].reverse();

/** A section counts as current once the focus is this close to its start. */
const SECTION_ENTRY_OFFSET_PX = 150;

const getSectionPath = (id: SectionId): string => {
  if (id === "intro") return "~";
  if (id === "thanks") return "~/exit";
  if (isExperienceSectionId(id)) return "~/experience";
  if (id === "languages" || id === "tools" || id === "frameworks") {
    return "~/skills";
  }
  return `~/${id}`;
};

const clampUnit = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * Footer minimap of the desktop world. The bracket marks the camera, the dot
 * marks the ball; they separate while the viewer pans.
 *
 * Positions are written to the DOM from a store subscription rather than
 * rendered, so the 20Hz camera updates never re-render React.
 */
const WorldProgress: React.FC = () => {
  const jumpTo = useWorldStore((state) => state.jumpTo);
  const sections = useWorldStore((state) => state.sections);
  const viewRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<HTMLSpanElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const apply = (
      state: ReturnType<typeof useWorldStore.getState>,
    ): void => {
      const maxX = state.sections.thanks.x;
      if (maxX <= 0) return;

      const cameraProgress = clampUnit(state.cameraX / maxX);
      // Translate percentages resolve against the full-width track layer
      viewRef.current?.style.setProperty(
        "transform",
        `translateX(${cameraProgress * 100}%)`,
      );
      ballRef.current?.style.setProperty(
        "transform",
        `translateX(${clampUnit(state.ballX / maxX) * 100}%)`,
      );

      const percent = `${Math.round(cameraProgress * 100)}`.padStart(3, "0");
      if (percentRef.current && percentRef.current.textContent !== `${percent}%`) {
        percentRef.current.textContent = `${percent}%`;
      }

      const current =
        SECTIONS_LAST_FIRST.find(
          (id) =>
            state.sections[id].x <= state.focusX + SECTION_ENTRY_OFFSET_PX,
        ) ?? "intro";
      const path = getSectionPath(current);
      if (pathRef.current && pathRef.current.textContent !== path) {
        pathRef.current.textContent = path;
      }
    };

    apply(useWorldStore.getState());
    return useWorldStore.subscribe(apply);
  }, []);

  const maxX = sections.thanks.x;

  return (
    <nav className="world-progress" aria-label="World progress">
      <span ref={pathRef} className="world-progress-path">
        ~
      </span>

      <div className="world-progress-rail">
        <span className="world-progress-line" aria-hidden="true" />

        {maxX > 0 &&
          RAIL_TICKS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className="world-progress-tick"
              style={{ left: `${clampUnit(sections[id].x / maxX) * 100}%` }}
              data-label={label}
              aria-label={`Jump to ${label}`}
              onClick={() => jumpTo(id)}
            />
          ))}

        <div ref={viewRef} className="world-progress-layer" aria-hidden="true">
          <span className="world-progress-view" />
        </div>
        <div ref={ballRef} className="world-progress-layer" aria-hidden="true">
          <span className="world-progress-ball" />
        </div>
      </div>

      <span ref={percentRef} className="world-progress-percent">
        000%
      </span>
    </nav>
  );
};

export default WorldProgress;
