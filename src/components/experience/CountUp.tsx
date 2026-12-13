import React, { useLayoutEffect, useRef } from "react";

const COUNT_MS = 900;
const NUMBER_PATTERN = /^(\D*)(\d+)(.*)$/;

interface CountUpProps {
  /** e.g. "100+": the digits count up, the prefix and suffix stay put. */
  value: string;
  play: boolean;
  delayMs?: number;
}

/**
 * A figure that counts up from zero once `play` turns true. Digits are written
 * straight to the DOM, so counting never re-renders React. Values without
 * digits render as-is.
 */
const CountUp: React.FC<CountUpProps> = ({ value, play, delayMs = 0 }) => {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    const match = NUMBER_PATTERN.exec(value);
    if (!element || !match || !play) return;

    const [, prefix, digits, suffix] = match;
    const target = Number(digits);
    const write = (count: number) => {
      element.textContent = `${prefix}${count}${suffix}`;
    };

    write(0);
    const start = performance.now() + delayMs;
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / COUNT_MS));
      const eased = 1 - (1 - progress) ** 3;
      write(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      element.textContent = value;
    };
  }, [delayMs, play, value]);

  return <span ref={ref}>{value}</span>;
};

export default CountUp;
