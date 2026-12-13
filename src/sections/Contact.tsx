import { motion, useReducedMotion } from "framer-motion";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import ContactPanel from "../components/contact/ContactPanel";
import PixelEmblem from "../components/experience/PixelEmblem";
import {
  useColliderBounds,
  type ColliderBoundsHandler,
} from "../hooks/useColliderBounds";
import { useRangeOpacity } from "../hooks/useWorldFocus";
import { useWorldStore } from "../state/useWorldStore";
import { WORLD_FLOOR_OFFSET } from "../typesConstants";

interface ContactProps {
  centerX: number;
  onBoundsChange?: ColliderBoundsHandler;
}

const PANEL_COLLIDER = "Contact-Panel";
const ENVELOPE_COLLIDER = "Contact-Envelope";

/**
 * The last screen: a heading, a terminal readout of contact links and the
 * resume, and a pixel envelope on the floor the ball can knock. The readout
 * boots in the first time the screen comes into focus.
 */
const Contact: React.FC<ContactProps> = ({
  centerX,
  onBoundsChange,
}) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const envelopeRef = useRef<HTMLDivElement>(null);
  const [sectionWidth, setSectionWidth] = useState(0);
  const [hasArrived, setHasArrived] = useState(false);
  const shouldReduceMotion = useReducedMotion();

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

  useColliderBounds(panelRef, PANEL_COLLIDER, onBoundsChange, centerX);
  useColliderBounds(envelopeRef, ENVELOPE_COLLIDER, onBoundsChange, centerX);

  // focusX equals the section's left x while it fills the screen
  const isInFocus = useWorldStore(
    (state) =>
      sectionWidth > 0 &&
      Math.abs(state.focusX - centerX) < sectionWidth / 2,
  );
  const envelopeHit = useWorldStore((state) =>
    state.lastColliderHit?.title === ENVELOPE_COLLIDER
      ? state.lastColliderHit.sequence
      : undefined,
  );

  useEffect(() => {
    if (isInFocus) setHasArrived(true);
  }, [isInFocus]);

  const opacity = useRangeOpacity(centerX, centerX + sectionWidth - 600);

  return (
    <motion.section
      ref={sectionRef}
      className="contact-section absolute top-0 flex h-screen min-w-screen items-center"
      data-boot={hasArrived ? "play" : "armed"}
      style={{
        left: `${centerX}px`,
        width: "100vw",
      }}
      animate={{ opacity }}
      transition={{
        type: "spring",
        stiffness: 100,
        damping: 20,
        mass: 0.5,
      }}
    >
      <div className="contact-layout">
        <div className="contact-intro">
          <h1 className="contact-heading">
            LET&apos;S
            <br />
            TALK.
          </h1>
          <p className="contact-description">
            Have an opportunity, a project worth building, or a basketball
            score to settle? My inbox is open.
          </p>
        </div>

        <div ref={panelRef} className="contact-panel-frame">
          <ContactPanel />
        </div>
      </div>

      <div
        ref={envelopeRef}
        className="contact-envelope"
        style={{ bottom: `${WORLD_FLOOR_OFFSET}px` }}
      >
        <PixelEmblem
          emblem="envelope"
          glitchKey={shouldReduceMotion ? undefined : envelopeHit}
        />
      </div>
    </motion.section>
  );
};

export default Contact;
