import { motion } from "framer-motion";
import { Check, Copy, Download, ExternalLink, Mail } from "lucide-react";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import ResumePreview from "../components/ResumePreview";
import {
  useColliderBounds,
  type ColliderBoundsHandler,
} from "../hooks/useColliderBounds";
import { useRangeOpacity } from "../hooks/useWorldFocus";
import { RESUME_URL } from "../lib/resume";

interface ContactProps {
  centerX: number;
  onBoundsChange?: ColliderBoundsHandler;
}

const CONTACT_EMAIL = "rpahang2@gmail.com";

const Contact: React.FC<ContactProps> = ({
  centerX,
  onBoundsChange,
}) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const resumePreviewRef = useRef<HTMLDivElement>(null);
  const copyResetTimerRef = useRef<number | null>(null);
  const [sectionWidth, setSectionWidth] = useState(0);
  const [copied, setCopied] = useState(false);

  useLayoutEffect(() => {
    const measureSection = () => {
      if (sectionRef.current) {
        setSectionWidth(sectionRef.current.getBoundingClientRect().width);
      }
    };

    measureSection();
    window.addEventListener("resize", measureSection);
    return () => window.removeEventListener("resize", measureSection);
  }, []);

  const measureResume = useColliderBounds(
    resumePreviewRef,
    "Contact-Resume",
    onBoundsChange,
    centerX,
  );

  useEffect(
    () => () => {
      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current);
      }
    },
    [],
  );

  const opacity = useRangeOpacity(centerX, centerX + sectionWidth - 600);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);

      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current);
      }
      copyResetTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyResetTimerRef.current = null;
      }, 2000);
    } catch {
      window.location.href = `mailto:${CONTACT_EMAIL}`;
    }
  };

  return (
    <motion.section
      ref={sectionRef}
      className="contact-section absolute top-0 flex h-screen min-w-screen items-center"
      style={{
        left: `${centerX}px`,
        width: "100vw",
      }}
      animate={{
        opacity,
        scale: 0.96 + 0.04 * opacity,
      }}
      transition={{
        type: "spring",
        stiffness: 100,
        damping: 20,
        mass: 0.5,
      }}
      onAnimationComplete={measureResume}
    >
      <div className="contact-layout">
        <motion.div
          className="contact-intro"
          initial={{ opacity: 0, x: -36 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
        >
          <p className="contact-kicker">05 // contact</p>
          <h1 className="contact-heading">
            LET&apos;S
            <br />
            TALK.
          </h1>
          <p className="contact-description">
            Have an opportunity, a project worth building, or a basketball
            score to settle? My inbox is open.
          </p>

          <div className="contact-email-line">
            <Mail aria-hidden="true" />
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label={copied ? "Email copied" : "Copy email address"}
            >
              {copied ? (
                <Check aria-hidden="true" />
              ) : (
                <Copy aria-hidden="true" />
              )}
              <span aria-live="polite">{copied ? "COPIED" : "COPY"}</span>
            </button>
          </div>
        </motion.div>

        <motion.div
          className="contact-resume"
          initial={{ opacity: 0, x: 36 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.12, duration: 0.55, ease: "easeOut" }}
        >
          <div className="contact-resume-toolbar">
            <div className="contact-resume-path">
              <span aria-hidden="true">▣</span>
              <span>~/files/resume.pdf</span>
            </div>
            <div className="contact-resume-actions">
              <a href={RESUME_URL} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden="true" />
                OPEN
              </a>
              <a href={RESUME_URL} download="Randy-Pahang-II-Resume.pdf">
                <Download aria-hidden="true" />
                DOWNLOAD
              </a>
            </div>
          </div>

          <div ref={resumePreviewRef} className="contact-resume-preview">
            <ResumePreview src={RESUME_URL} />
          </div>
        </motion.div>
      </div>
    </motion.section>
  );
};

export default Contact;
