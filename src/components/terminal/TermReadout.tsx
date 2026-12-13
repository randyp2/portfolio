import React from "react";

/**
 * Terminal-window readouts shared by the experience levels and contact.
 *
 * Boot animation: put `data-boot="armed"` on an ancestor to hide the readout,
 * then `data-boot="play"` to print it. Each command and printed line carries
 * its own delay (ms after play), so callers choreograph the sequence.
 */

const asDelay = (delayMs: number): React.CSSProperties =>
  ({ "--delay": `${delayMs}ms` }) as React.CSSProperties;

interface TermReadoutProps {
  /** Shown in the title bar, e.g. "~/experience/jt4.log". */
  title: string;
  children: React.ReactNode;
  className?: string;
}

export const TermReadout: React.FC<TermReadoutProps> = ({
  title,
  children,
  className,
}) => (
  <div className={className ? `term-readout ${className}` : "term-readout"}>
    <div className="term-readout-bar" aria-hidden="true">
      <i />
      <i />
      <i />
      <span>{title}</span>
    </div>
    {children}
  </div>
);

interface ReadoutCommandProps {
  text: string;
  delayMs: number;
  typeMs?: number;
}

/** A "$ command" line that types out. Decorative, so hidden from screen readers. */
export const ReadoutCommand: React.FC<ReadoutCommandProps> = ({
  text,
  delayMs,
  typeMs = 400,
}) => (
  <p className="term-readout-command" aria-hidden="true">
    <span
      style={
        {
          ...asDelay(delayMs),
          "--chars": text.length,
          "--type-ms": `${typeMs}ms`,
        } as React.CSSProperties
      }
    >
      {text}
    </span>
  </p>
);

interface ReadoutLineProps {
  label: React.ReactNode;
  value: React.ReactNode;
  delayMs: number;
}

/** "> label ........ value", printed at its delay. */
export const ReadoutLine: React.FC<ReadoutLineProps> = ({
  label,
  value,
  delayMs,
}) => (
  <li className="term-readout-print" style={asDelay(delayMs)}>
    <span className="term-readout-label">{label}</span>
    <span className="term-readout-leader" aria-hidden="true" />
    {value}
  </li>
);

interface ReadoutPrintProps {
  delayMs: number;
  children: React.ReactNode;
  className?: string;
}

/** Any block that prints at its delay. */
export const ReadoutPrint: React.FC<ReadoutPrintProps> = ({
  delayMs,
  children,
  className,
}) => (
  <div
    className={className ? `term-readout-print ${className}` : "term-readout-print"}
    style={asDelay(delayMs)}
  >
    {children}
  </div>
);
