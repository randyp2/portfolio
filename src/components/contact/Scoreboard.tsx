import React, { useEffect, useState } from "react";
import { ABOUT_LINKS } from "../../content/about";
import { CONTACT_EMAIL, CONTACT_FORM_KEY } from "../../content/contact";
import { useCopyEmail } from "../../hooks/useCopyEmail";
import { RESUME_URL } from "../../lib/resume";
import ContactMessage from "./ContactMessage";

const RESUME_FILE_NAME = "Randy-Pahang-II-Resume.pdf";
const SHOT_CLOCK_SECONDS = 24;
const SOCIAL_LABELS: ReadonlySet<string> = new Set(["LinkedIn", "GitHub"]);
const SOCIAL_LINKS = ABOUT_LINKS.filter((link) => SOCIAL_LABELS.has(link.label));

const toDigits = (value: number): string => String(value).padStart(2, "0");

/** LED digits over a dim "88", like an unlit segment display. */
const LedDigits: React.FC<{ value: string }> = ({ value }) => (
  <span className="scoreboard-digits">
    <span className="scoreboard-digits-ghost" aria-hidden="true">
      88
    </span>
    <span className="scoreboard-digits-lit">{value}</span>
  </span>
);

/** Counts 24 down to 0 and loops while running. Decorative, so never announced. */
const ShotClock: React.FC<{ isRunning: boolean }> = ({ isRunning }) => {
  const [seconds, setSeconds] = useState(SHOT_CLOCK_SECONDS);

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setSeconds((current) => (current === 0 ? SHOT_CLOCK_SECONDS : current - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  return (
    <div className="scoreboard-team" aria-hidden="true">
      <span className="scoreboard-label">Shot clock</span>
      <LedDigits value={toDigits(seconds)} />
    </div>
  );
};

/** Every way to reach Randy, as scoreboard rows. Never depends on scoring. */
export const ScoreboardLinks: React.FC = () => {
  const [copied, copyEmail] = useCopyEmail(CONTACT_EMAIL);

  return (
    <ul className="scoreboard-links">
      <li>
        <span className="scoreboard-label">Email</span>
        {CONTACT_FORM_KEY ? (
          <ContactMessage accessKey={CONTACT_FORM_KEY} />
        ) : (
          <>
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            <button
              type="button"
              className="scoreboard-action"
              onClick={() => void copyEmail()}
              aria-label={copied ? "Email copied" : "Copy email address"}
            >
              {copied ? "[copied]" : "[copy]"}
            </button>
          </>
        )}
      </li>
      {SOCIAL_LINKS.map((link) => (
        <li key={link.label}>
          <span className="scoreboard-label">{link.label}</span>
          <a href={link.href} target="_blank" rel="noopener noreferrer">
            {link.detail}
          </a>
        </li>
      ))}
      <li>
        <span className="scoreboard-label">Resume</span>
        <a href={RESUME_URL} target="_blank" rel="noopener noreferrer">
          resume.pdf
        </a>
        <a
          className="scoreboard-action"
          href={RESUME_URL}
          download={RESUME_FILE_NAME}
        >
          [download]
        </a>
      </li>
    </ul>
  );
};

interface ScoreboardProps {
  visitorScore: number;
  /** Shown on the ticker line; announced politely to screen readers. */
  message: string;
  isClockRunning: boolean;
  /** Leaves out the link rows, for layouts that show ScoreboardLinks elsewhere. */
  hideLinks?: boolean;
}

/**
 * The arena scoreboard: the score, a message ticker, and every way to reach
 * Randy. Links never depend on scoring.
 */
const Scoreboard: React.FC<ScoreboardProps> = ({
  visitorScore,
  message,
  isClockRunning,
  hideLinks = false,
}) => (
  <div className="scoreboard">
    <div className="scoreboard-score">
      <div className="scoreboard-team">
        <span className="scoreboard-label">Randy</span>
        <LedDigits value="00" />
      </div>
      {/* A basket resets the shot clock */}
      <ShotClock key={visitorScore} isRunning={isClockRunning} />
      <div className="scoreboard-team">
        <span className="scoreboard-label">You</span>
        <LedDigits value={toDigits(visitorScore)} />
      </div>
    </div>

    <p className="scoreboard-ticker" aria-live="polite">
      {message}
    </p>

    {!hideLinks && <ScoreboardLinks />}
  </div>
);

export default Scoreboard;
