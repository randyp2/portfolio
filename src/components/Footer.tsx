import React from "react";
import WorldProgress from "./WorldProgress";

const Footer: React.FC = () => {
  return (
    <footer className="fixed bottom-3 left-3 right-3 z-40 mx-auto max-w-[1240px] px-4 py-2.5">
      <div className="flex items-center gap-10 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--terminal-muted)]">
        <div className="flex shrink-0 items-center gap-3">
          <span className="terminal-dot shrink-0" />
          <span>
            drag orb → set vector → release to execute
          </span>
        </div>
        <WorldProgress />
      </div>
    </footer>
  );
};

export default Footer;
