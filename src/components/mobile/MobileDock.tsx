import React, { useEffect, useRef } from "react";
import { MOBILE_DOCK_HEIGHT_PX } from "./mobileBallShared";

/** Page sections in order, with the path the dock shows while each is on screen. */
const DOCK_SECTIONS: readonly { id: string; path: string }[] = [
  { id: "intro", path: "~" },
  { id: "about", path: "~/about" },
  { id: "experience", path: "~/experience" },
  { id: "projects", path: "~/projects" },
  { id: "skills", path: "~/skills" },
  { id: "contact", path: "~/contact" },
  { id: "thanks", path: "~/exit" },
];

/** A section is current once its top passes this fraction of the screen height. */
const SECTION_ENTRY_FRACTION = 0.5;

const setTextIfChanged = (element: HTMLElement | null, text: string): void => {
  if (element && element.textContent !== text) element.textContent = text;
};

/**
 * The phone version of the desktop footer: a fixed bar whose top edge is the
 * floor the ball rests on, with the current section's path and how far down
 * the page the visitor is. Written to the DOM on scroll, never re-rendered.
 */
const MobileDock: React.FC = () => {
  const pathRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const root = document.documentElement;
      const scrollable = root.scrollHeight - window.innerHeight;
      const progress = scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0;
      const entryY = window.innerHeight * SECTION_ENTRY_FRACTION;
      const current = DOCK_SECTIONS.reduce((found, section) => {
        const top = document.getElementById(section.id)?.getBoundingClientRect().top;
        return top !== undefined && top <= entryY ? section : found;
      }, DOCK_SECTIONS[0]);

      // Text writes invalidate layout, so only write what changed
      const percent = `${String(Math.round(progress * 100)).padStart(3, "0")}%`;
      setTextIfChanged(pathRef.current, current.path);
      setTextIfChanged(percentRef.current, percent);
      fillRef.current?.style.setProperty("transform", `scaleX(${progress})`);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <footer className="mobile-dock" style={{ height: MOBILE_DOCK_HEIGHT_PX }}>
      <span ref={pathRef} className="mobile-dock-path">
        ~
      </span>
      <span className="mobile-dock-rail" aria-hidden="true">
        <span ref={fillRef} className="mobile-dock-fill" />
      </span>
      <span ref={percentRef} className="mobile-dock-percent">
        000%
      </span>
    </footer>
  );
};

export default MobileDock;
