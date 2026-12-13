import React from "react";
import {
  CHICAGO_SKYLINE,
  SKYLINE_HEIGHT,
  SKYLINE_WIDTH,
  VEGAS_SKYLINE,
} from "./skylineLayout";

export type SkylineCity = "vegas" | "chicago";

const LAYOUTS: Readonly<Record<SkylineCity, typeof VEGAS_SKYLINE>> = {
  vegas: VEGAS_SKYLINE,
  chicago: CHICAGO_SKYLINE,
};

interface SkylineProps {
  city: SkylineCity;
}

/** A pixel city skyline, scaled uniformly to fill the screen's width. */
const Skyline: React.FC<SkylineProps> = ({ city }) => (
  <svg
    className="thanks-skyline"
    data-city={city}
    viewBox={`0 0 ${SKYLINE_WIDTH} ${SKYLINE_HEIGHT}`}
    preserveAspectRatio="xMidYMax slice"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <defs>
      {/* The Las Vegas pyramid's light beam fades out as it rises */}
      <linearGradient id="thanks-beam-fade" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="var(--terminal-green-bright)" stopOpacity="0.5" />
        <stop offset="1" stopColor="var(--terminal-green-bright)" stopOpacity="0" />
      </linearGradient>
    </defs>
    {LAYOUTS[city].map((rect, index) => (
      <rect
        key={index}
        className={`thanks-skyline-${rect.kind}`}
        x={rect.x}
        y={rect.y}
        width={rect.width}
        height={rect.height}
        fill={rect.kind === "beam" ? "url(#thanks-beam-fade)" : undefined}
        style={
          rect.delayMs === undefined
            ? undefined
            : { animationDelay: `${rect.delayMs}ms` }
        }
      />
    ))}
  </svg>
);

export default Skyline;
