import React from "react";
import WorldProgress from "./WorldProgress";

const Footer: React.FC = () => {
  return (
    <footer className="fixed bottom-3 left-3 right-3 z-40 mx-auto max-w-[1240px] px-4 py-2.5">
      <div className="flex items-center text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--terminal-muted)]">
        <WorldProgress />
      </div>
    </footer>
  );
};

export default Footer;
