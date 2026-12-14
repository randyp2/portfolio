import { motion } from "framer-motion";
import React, { useRef } from "react";
import {
  useColliderBounds,
  type ColliderBoundsHandler,
} from "../../hooks/useColliderBounds";
import { RESUME_URL } from "../../lib/resume";
import ResumePreview from "../ResumePreview";

const RESUME_FILE_NAME = "Randy-Pahang-II-Resume.pdf";

interface ResumeRewardProps {
  layoutKey: number;
  onBoundsChange?: ColliderBoundsHandler;
}

/**
 * The prize for a first basket: the resume's whole first page, printed in
 * from the top at true page proportions. The page is a collider, and a
 * link to the full PDF.
 */
const ResumeReward: React.FC<ResumeRewardProps> = ({
  layoutKey,
  onBoundsChange,
}) => {
  const pageRef = useRef<HTMLAnchorElement>(null);

  useColliderBounds(pageRef, "Contact-Resume", onBoundsChange, layoutKey);

  return (
    <motion.div
      className="contact-resume"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      <div className="contact-resume-bar">
        <span className="contact-resume-unlocked">Resume unlocked</span>
        <span className="contact-resume-actions">
          <a href={RESUME_URL} target="_blank" rel="noopener noreferrer">
            [open]
          </a>
          <a href={RESUME_URL} download={RESUME_FILE_NAME}>
            [download]
          </a>
        </span>
      </div>
      <a
        ref={pageRef}
        className="contact-resume-page"
        data-collider-id="Contact-Resume"
        href={RESUME_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open resume PDF"
      >
        <ResumePreview src={RESUME_URL} />
      </a>
    </motion.div>
  );
};

export default ResumeReward;
