import React, { useEffect, useRef, useState } from "react";
import { onShot } from "../../state/runStats";

const BURST_MS = 1100;
const PARTICLES_PER_BURST = 18;
const BURST_COLORS = ["accent", "primary", "leather", "text"] as const;

interface Burst {
  id: number;
  /** Percent of the sky's width and height. */
  x: number;
  y: number;
  color: (typeof BURST_COLORS)[number];
}

/** Particle offsets for one burst: a ring with a little jitter. */
const PARTICLE_OFFSETS = Array.from({ length: PARTICLES_PER_BURST }, (_, index) => {
  const angle = (index / PARTICLES_PER_BURST) * Math.PI * 2;
  const reach = index % 2 === 0 ? 150 : 110;
  return { dx: Math.cos(angle) * reach, dy: Math.sin(angle) * reach };
});

interface FireworksProps {
  /** Only launches while the finale is on screen set off fireworks. */
  isActive: boolean;
}

/** Pixel fireworks over the skyline, one burst per ball launch. */
const Fireworks: React.FC<FireworksProps> = ({ isActive }) => {
  const [bursts, setBursts] = useState<readonly Burst[]>([]);
  const nextIdRef = useRef(0);

  useEffect(() => {
    if (!isActive) return;
    const timers = new Set<number>();
    const unsubscribe = onShot(() => {
      const burst: Burst = {
        id: nextIdRef.current++,
        x: 15 + Math.random() * 70,
        y: 12 + Math.random() * 30,
        color: BURST_COLORS[Math.floor(Math.random() * BURST_COLORS.length)],
      };
      setBursts((current) => [...current, burst]);
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        setBursts((current) => current.filter((item) => item.id !== burst.id));
      }, BURST_MS);
      timers.add(timer);
    });
    return () => {
      unsubscribe();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [isActive]);

  return (
    <div className="thanks-fireworks" aria-hidden="true">
      {bursts.map((burst) => (
        <span
          key={burst.id}
          className="thanks-burst"
          data-color={burst.color}
          style={{ left: `${burst.x}%`, top: `${burst.y}%` }}
        >
          {PARTICLE_OFFSETS.map((offset, index) => (
            <i
              key={index}
              style={
                {
                  "--dx": `${offset.dx}px`,
                  "--dy": `${offset.dy}px`,
                } as React.CSSProperties
              }
            />
          ))}
        </span>
      ))}
    </div>
  );
};

export default Fireworks;
