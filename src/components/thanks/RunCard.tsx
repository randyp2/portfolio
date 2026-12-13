import React from "react";
import type { RunSnapshot } from "../../state/runStats";
import { EXPERIENCE_PATH } from "../../content/experience";
import CountUp from "../experience/CountUp";

const ROW_STAGGER_MS = 160;
/** Upcoming roles are on the map but not clearable yet. */
const CLEARABLE_LEVELS = EXPERIENCE_PATH.filter((item) => !item.isUpcoming).length;

/** "41k px" past a thousand, so the figure stays short. */
const formatDistance = (px: number): string =>
  px < 1000 ? `${Math.round(px)} px` : `${Math.round(px / 1000)}k px`;

const formatPlayed = (ms: number): string => {
  const totalSeconds = Math.round(ms / 1000);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${Math.floor(totalSeconds / 60)}:${seconds}`;
};

interface RunCardProps {
  run: RunSnapshot;
  /** Counts each figure up from zero; otherwise they show at once. */
  shouldCount: boolean;
}

/** The arcade end screen: this visitor's run, stat by stat. */
const RunCard: React.FC<RunCardProps> = ({ run, shouldCount }) => {
  const rows = [
    { label: "Levels cleared", value: `${run.levelsReached}/${CLEARABLE_LEVELS}` },
    { label: "Shots taken", value: String(run.shots) },
    { label: "Baskets", value: String(run.baskets) },
    { label: "Ball traveled", value: formatDistance(run.distancePx) },
    { label: "Time played", value: formatPlayed(run.playedMs) },
  ];

  return (
    <section className="thanks-run" aria-label="Your run">
      <h3 className="thanks-run-title">Your run</h3>
      <ul>
        {rows.map((row, index) => (
          <li key={row.label}>
            <span>{row.label}</span>
            <span className="thanks-run-leader" aria-hidden="true" />
            <strong>
              <CountUp
                value={row.value}
                play={shouldCount}
                delayMs={200 + index * ROW_STAGGER_MS}
              />
            </strong>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default RunCard;
