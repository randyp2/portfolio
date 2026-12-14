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
  if (id === "languages" || id === "systems" || id === "tools" || id === "frameworks") {
    return "~/skills";
  }
  return `~/${id}`;
};

const clampUnit = (value: number): number => Math.min(1, Math.max(0, value));

type WorldSections = ReturnType<typeof useWorldStore.getState>["sections"];

/** Section whose start the given world x has reached. */
const getSectionAt = (sections: WorldSections, x: number): SectionId =>
  SECTIONS_LAST_FIRST.find(
    (id) => sections[id].x <= x + SECTION_ENTRY_OFFSET_PX,
  ) ?? "intro";

/**
 * Footer minimap of the desktop world. The bracket marks the camera, the dot
 * marks the ball; they separate while the viewer pans.
 *
 * The rail is a scrubber: click to glide the camera there, drag to scrub.
 * Holding keeps the ball from dropping in until release. Ticks jump the ball.
 *
 * Positions are written to the DOM from a store subscription rather than
 * rendered, so the 20Hz camera updates never re-render React.
 */
const WorldProgress: React.FC = () => {
  const jumpTo = useWorldStore((state) => state.jumpTo);
  const requestPan = useWorldStore((state) => state.requestPan);
  const sections = useWorldStore((state) => state.sections);
  // Aiming the ball often drags the cursor across the footer; stay inert then
  const isAiming = useWorldStore((state) => state.ballLaunch !== null);
  const railRef = useRef<HTMLDivElement>(null);
  const scrubberRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<HTMLSpanElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const lastScrubProgressRef = useRef<number>(0);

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

      const percent = Math.round(cameraProgress * 100);
      const percentText = `${`${percent}`.padStart(3, "0")}%`;
      if (percentRef.current && percentRef.current.textContent !== percentText) {
        percentRef.current.textContent = percentText;
        scrubberRef.current?.setAttribute("aria-valuenow", `${percent}`);
      }

      const path = getSectionPath(getSectionAt(state.sections, state.focusX));
      if (pathRef.current && pathRef.current.textContent !== path) {
        pathRef.current.textContent = path;
        scrubberRef.current?.setAttribute("aria-valuetext", path);
      }
    };

    apply(useWorldStore.getState());
    return useWorldStore.subscribe(apply);
  }, []);

  const maxX = sections.thanks.x;

  /** Rail progress (0..1) under a pointer x. */
  const getRailProgress = (clientX: number): number => {
    const rect = railRef.current?.getBoundingClientRect();
    return rect ? clampUnit((clientX - rect.left) / rect.width) : 0;
  };

  const scrubTo = (clientX: number): void => {
    lastScrubProgressRef.current = getRailProgress(clientX);
    requestPan(lastScrubProgressRef.current * maxX, true);
  };

  /** Moves the hover marker and labels it with the section under the pointer. */
  const updateGhost = (clientX: number): void => {
    const ghost = ghostRef.current;
    if (!ghost) return;
    const progress = getRailProgress(clientX);
    ghost.style.transform = `translateX(${progress * 100}%)`;
    ghost.dataset.label = getSectionPath(getSectionAt(sections, progress * maxX));
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    railRef.current?.setAttribute("data-scrubbing", "true");
    scrubTo(event.clientX);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    updateGhost(event.clientX);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      scrubTo(event.clientX);
    }
  };

  /**
   * Ends a scrub. Runs on lostpointercapture, which fires after pointerup and
   * also when the browser drops capture on its own (window blur, gestures),
   * so the camera is never left held.
   */
  const endScrub = () => {
    railRef.current?.removeAttribute("data-scrubbing");
    requestPan(lastScrubProgressRef.current * maxX, false);
  };

  // Arrow keys already pan through the global handler; add the slider jumps
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Home") requestPan(0, false);
    if (event.key === "End") requestPan(maxX, false);
  };

  return (
    <nav className="world-progress" aria-label="World progress">
      <span ref={pathRef} className="world-progress-path">
        ~
      </span>

      <div
        ref={railRef}
        className="world-progress-rail"
        data-aiming={isAiming}
      >
        <span className="world-progress-line" aria-hidden="true" />

        <div
          ref={scrubberRef}
          className="world-progress-scrubber"
          role="slider"
          tabIndex={0}
          aria-label="Scroll through portfolio"
          aria-valuemin={0}
          aria-valuemax={100}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onLostPointerCapture={endScrub}
          onKeyDown={handleKeyDown}
        />
        <div ref={ghostRef} className="world-progress-layer world-progress-ghost" aria-hidden="true" />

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
