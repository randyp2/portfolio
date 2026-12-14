import { useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { getRunSnapshot, resetRun, type RunSnapshot } from "../../state/runStats";
import type { SkylineCity } from "./Skyline";

/** How long the credits roll; also drives the roll's CSS animation. */
export const CREDITS_MS = 12000;
/** The screen glitches, and the city swaps to Chicago halfway through. */
const GLITCH_MS = 1100;
/** Chicago builds itself and its title card holds before the end screen. */
const ARRIVAL_MS = 3400;

export type FinalePhase = "waiting" | "credits" | "glitch" | "arrival" | "card";

/** Timed phases and where each one leads. */
const PHASE_STEPS: Partial<Record<FinalePhase, { ms: number; next: FinalePhase }>> = {
  credits: { ms: CREDITS_MS, next: "glitch" },
  glitch: { ms: GLITCH_MS, next: "arrival" },
  arrival: { ms: ARRIVAL_MS, next: "card" },
};

export interface FinaleState {
  phase: FinalePhase;
  /** This visitor's run, read once when the end card appears. */
  run: RunSnapshot | null;
  city: SkylineCity;
  /** Jumps from the credits straight to the glitch. */
  skip: () => void;
  /** Clears the run and arms the finale to play again on the next arrival. */
  restart: () => void;
}

/**
 * The finale's timeline: credits over Las Vegas, a glitch that swaps the city
 * to Chicago, the arrival title, then the end card. Starts the first time
 * `isActive` turns true, and again after a restart once `isActive` has
 * gone false and back. Reduced motion goes straight to the card over
 * Chicago.
 */
export function useFinalePhases(isActive: boolean): FinaleState {
  const shouldReduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<FinalePhase>("waiting");
  const [run, setRun] = useState<RunSnapshot | null>(null);
  const [city, setCity] = useState<SkylineCity>("vegas");
  // After a restart, the visitor must leave before the finale can play again
  const [isArmed, setIsArmed] = useState(true);

  useEffect(() => {
    if (!isActive) setIsArmed(true);
  }, [isActive]);

  useEffect(() => {
    if (!isActive || !isArmed || phase !== "waiting") return;
    if (shouldReduceMotion) {
      setCity("chicago");
      setPhase("card");
    } else {
      setPhase("credits");
    }
  }, [isActive, isArmed, phase, shouldReduceMotion]);

  useEffect(() => {
    const step = PHASE_STEPS[phase];
    if (!step) return;
    const timer = window.setTimeout(() => setPhase(step.next), step.ms);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // The swap hides behind the worst of the glitch
  useEffect(() => {
    if (phase !== "glitch") return;
    const timer = window.setTimeout(() => setCity("chicago"), GLITCH_MS / 2);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === "card") setRun(getRunSnapshot());
  }, [phase]);

  const skip = useCallback(() => setPhase("glitch"), []);

  const restart = useCallback(() => {
    resetRun();
    setRun(null);
    setCity("vegas");
    setPhase("waiting");
    setIsArmed(false);
  }, []);

  return { phase, run, city, skip, restart };
}
