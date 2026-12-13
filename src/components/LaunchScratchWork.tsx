import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { estimateFloorIntercept, type BallLaunch } from "../physics/ballLaunch";
import type { SimplePhysics } from "../physics/SimplePhysics";
import { useStore } from "zustand";
import type { BallAimStore } from "./ballAimStore";
import { BALL_RADIUS } from "../typesConstants";
import { readReelValue, type LaunchScratchValues } from "./launchScratchReel";
import type { ScratchSide } from "./scratchSide";

/** The velocity and world conditions sampled when the aim settles. */
export interface LaunchScratchSample {
  launch: BallLaunch;
  ballY: number;
  floorY: number;
  gravity: number;
}

interface LaunchScratchWorkProps {
  aimStore: BallAimStore;
  launch: BallLaunch;
  physics: SimplePhysics;
  sample?: LaunchScratchSample;
  frozenValues?: LaunchScratchValues;
  /** Side of the ball to write on; chosen opposite the aim arrow. */
  side: ScratchSide;
}

const wholePixels = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const REEL_STEPS = 6;

interface ScratchNumberProps {
  field: keyof LaunchScratchValues;
  value: number;
  fractionDigits?: 0 | 2;
}

function ScratchNumber({ field, value, fractionDigits = 0 }: ScratchNumberProps) {
  const reelRef = useRef<HTMLSpanElement>(null);
  const [roll, setRoll] = useState({ from: value, to: value });

  useLayoutEffect(() => {
    const reel = reelRef.current;
    if (reel && roll.to !== value) setRoll({ from: readReelValue(reel), to: value });
  }, [roll.to, value]);

  const format = (number: number) => fractionDigits
    ? number.toFixed(fractionDigits)
    : wholePixels.format(number);
  const rolling = format(roll.from) !== format(roll.to);
  const rows = rolling
    ? Array.from({ length: REEL_STEPS }, (_, step) => roll.from + (roll.to - roll.from) * (step / REEL_STEPS))
    : [];
  rows.push(roll.to);

  return (
    <span className="launch-scratch-number">
      <span className="sr-only">{format(value)}</span>
      <span
        key={roll.to}
        ref={reelRef}
        className="launch-scratch-reel"
        style={{ "--launch-scratch-reel-steps": REEL_STEPS } as CSSProperties}
        data-scratch-field={field}
        data-rolling={rolling}
        aria-hidden="true"
      >
        {rows.map((number, step) => (
          <span key={step} data-value={number}>{format(number)}</span>
        ))}
      </span>
    </span>
  );
}

/** Shows the velocity components and free-flight equations above the ball. */
export default function LaunchScratchWork({ aimStore, launch, physics, sample, frozenValues, side }: LaunchScratchWorkProps) {
  const ballY = useStore(aimStore, (state) => sample?.ballY ?? state.ballY);
  const height = Math.max(0, (sample?.floorY ?? physics.worldHeight) - BALL_RADIUS - ballY);
  const displayedLaunch = sample?.launch ?? launch;
  const intercept = estimateFloorIntercept(displayedLaunch, height, sample?.gravity ?? physics.ballGravityY);
  const rangeFormula = height === 0 && displayedLaunch.vy < 0 ? "v₀² sin(2θ) / g" : "|Δx|";
  const vx = frozenValues?.vx ?? sample?.launch.vx ?? 0;
  const vy = frozenValues?.vy ?? sample?.launch.vy ?? 0;
  const time = frozenValues?.time ?? (sample ? intercept?.time : undefined) ?? 0;
  const distance = frozenValues?.distance ?? (sample ? intercept?.distance : undefined) ?? 0;

  return (
    <div className="launch-scratch-work" data-side={side}>
      <span>
        v₀ ≈ (
        <ScratchNumber field="vx" value={vx} />
        {", "}
        <ScratchNumber field="vy" value={vy} />
        ) px/s
      </span>
      <span>
        Δy = vᵧt + ½gt²
        {intercept && (
          <> ⇒ t<sub>floor</sub> ≈ <ScratchNumber field="time" value={time} fractionDigits={2} /> s</>
        )}
      </span>
      <strong>
        Δx = vₓt
        {intercept && (
          <> ⇒ R = {rangeFormula} ≈ <ScratchNumber field="distance" value={distance} /> px</>
        )}
      </strong>
    </div>
  );
}
