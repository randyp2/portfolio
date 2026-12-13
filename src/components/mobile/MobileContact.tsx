import { motion } from "framer-motion";
import Scoreboard from "../contact/Scoreboard";

const MobileContact: React.FC = () => (
  <section id="contact" className="mobile-contact-section">
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <h2 className="mobile-contact-heading">
        LET&apos;S
        <br />
        TALK.
      </h2>
      <p className="mobile-contact-description">
        Have an opportunity, a project worth building, or a basketball score
        to settle? My inbox is open.
      </p>

      <Scoreboard visitorScore={0} message="GAME ON" isClockRunning={false} />
    </motion.div>
  </section>
);

export default MobileContact;
