import React, { useEffect, useRef, useState } from "react";
import { ABOUT_LINKS } from "../../content/about";
import { RESUME_URL } from "../../lib/resume";
import ResumePreview from "../ResumePreview";
import {
  ReadoutCommand,
  ReadoutLine,
  ReadoutPrint,
  TermReadout,
} from "../terminal/TermReadout";

const CONTACT_EMAIL = "rpahang2@gmail.com";
const RESUME_FILE_NAME = "Randy-Pahang-II-Resume.pdf";
const COPIED_RESET_MS = 2000;
const SOCIAL_LABELS: ReadonlySet<string> = new Set(["LinkedIn", "GitHub"]);
const SOCIAL_LINKS = ABOUT_LINKS.filter((link) => SOCIAL_LABELS.has(link.label));

/** Boot timing (ms after play): links print one by one, then the files. */
const LINE_DELAY_MS = 880;
const LINE_STAGGER_MS = 150;
const FILES_COMMAND_DELAY_MS =
  LINE_DELAY_MS + (SOCIAL_LINKS.length + 1) * LINE_STAGGER_MS + 150;

/** Copies the email, falling back to a mailto link when the clipboard is blocked. */
const useCopyEmail = (): [boolean, () => Promise<void>] => {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resetTimerRef.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
    } catch {
      window.location.href = `mailto:${CONTACT_EMAIL}`;
      return;
    }
    setCopied(true);
    window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = window.setTimeout(() => setCopied(false), COPIED_RESET_MS);
  };

  return [copied, copy];
};

/**
 * Contact links and the resume as a terminal readout. Boots in when an
 * ancestor sets data-boot (see TermReadout.tsx); otherwise shows at once.
 */
const ContactPanel: React.FC = () => {
  const [copied, copyEmail] = useCopyEmail();

  return (
    <TermReadout title="~/contact" className="contact-panel">
      <ReadoutCommand text="ping randy" delayMs={400} />
      <ul className="term-readout-lines">
        <ReadoutLine
          label="email"
          delayMs={LINE_DELAY_MS}
          value={
            <span className="contact-panel-value">
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              <button
                type="button"
                className="contact-panel-action"
                onClick={() => void copyEmail()}
                aria-label={copied ? "Email copied" : "Copy email address"}
              >
                <span aria-live="polite">{copied ? "[copied]" : "[copy]"}</span>
              </button>
            </span>
          }
        />
        {SOCIAL_LINKS.map((link, index) => (
          <ReadoutLine
            key={link.label}
            label={link.label.toLowerCase()}
            delayMs={LINE_DELAY_MS + (index + 1) * LINE_STAGGER_MS}
            value={
              <a
                className="contact-panel-value"
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.detail}
              </a>
            }
          />
        ))}
      </ul>

      <ReadoutCommand text="ls ~/files" delayMs={FILES_COMMAND_DELAY_MS} />
      <ReadoutPrint delayMs={FILES_COMMAND_DELAY_MS + 450} className="contact-file">
        <a
          className="contact-file-thumb"
          href={RESUME_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open resume PDF"
        >
          <ResumePreview src={RESUME_URL} />
        </a>
        <div className="contact-file-meta">
          <span className="contact-file-name">resume.pdf</span>
          <span className="contact-file-actions">
            <a
              className="contact-panel-action"
              href={RESUME_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              [open]
            </a>
            <a
              className="contact-panel-action"
              href={RESUME_URL}
              download={RESUME_FILE_NAME}
            >
              [download]
            </a>
          </span>
          <span className="term-readout-caret" aria-hidden="true" />
        </div>
      </ReadoutPrint>
    </TermReadout>
  );
};

export default ContactPanel;
