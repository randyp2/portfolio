import React, { useEffect, useMemo, useState } from "react";
import type { ExperienceEmblem } from "../../content/experience";
import { PIXEL_EMBLEMS, PIXEL_EMBLEM_SIZE } from "./pixelEmblems";

const GLITCH_MS = 420;
/** Pixels overlap slightly so anti-aliasing never shows seams between them. */
const PIXEL_OVERLAP = 0.06;
const PIXEL_CLASS: Readonly<Record<string, string>> = {
  G: "pixel-emblem-outline",
  P: "pixel-emblem-accent",
  T: "pixel-emblem-highlight",
  D: "pixel-emblem-dim",
};

interface PixelEmblemProps {
  emblem: ExperienceEmblem;
  /** Changes on each ball hit; every change replays the glitch. */
  glitchKey?: number;
}

interface Pixel {
  x: number;
  y: number;
  className: string;
  /** Boot-in delay: top rows first, with a scattered order inside each row. */
  delayMs: number;
}

const toPixels = (rows: readonly string[]): Pixel[] =>
  rows.flatMap((row, y) =>
    Array.from(row).flatMap((char, x) => {
      const className = PIXEL_CLASS[char];
      if (!className) return [];
      return [{ x, y, className, delayMs: y * 28 + ((x * 7 + y * 13) % 11) * 18 }];
    }),
  );

/**
 * A 16x16 pixel-art emblem. Pixels boot in when an ancestor's `data-boot`
 * turns "play" (see TermReadout.tsx), and a ball hit glitches it.
 */
const PixelEmblem: React.FC<PixelEmblemProps> = ({ emblem, glitchKey }) => {
  const pixels = useMemo(() => toPixels(PIXEL_EMBLEMS[emblem]), [emblem]);
  const [isGlitching, setIsGlitching] = useState(false);

  useEffect(() => {
    if (glitchKey === undefined) return;
    setIsGlitching(true);
    const timer = window.setTimeout(() => setIsGlitching(false), GLITCH_MS);
    return () => window.clearTimeout(timer);
  }, [glitchKey]);

  return (
    <svg
      className="pixel-emblem"
      data-glitching={isGlitching}
      viewBox={`0 0 ${PIXEL_EMBLEM_SIZE} ${PIXEL_EMBLEM_SIZE}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {pixels.map((pixel) => (
        <rect
          key={`${pixel.x}-${pixel.y}`}
          className={pixel.className}
          x={pixel.x}
          y={pixel.y}
          width={1 + PIXEL_OVERLAP}
          height={1 + PIXEL_OVERLAP}
          style={{ "--pixel-delay": `${pixel.delayMs}ms` } as React.CSSProperties}
        />
      ))}
    </svg>
  );
};

export default PixelEmblem;
