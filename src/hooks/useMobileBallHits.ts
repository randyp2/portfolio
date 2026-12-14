import { useEffect, useState } from "react";
import { onMobileBallHit } from "../components/mobile/mobileBallShared";

/**
 * Counts the mobile ball's hits on one collider: undefined until the first
 * hit, then a number that changes on every hit (for animation keys). Pass
 * `isEnabled: false` to skip subscribing, e.g. on desktop.
 */
export function useMobileBallHits(colliderId: string, isEnabled: boolean): number | undefined {
  const [hits, setHits] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (!isEnabled) return;
    return onMobileBallHit((id) => {
      if (id === colliderId) setHits((current) => (current ?? 0) + 1);
    });
  }, [colliderId, isEnabled]);

  return hits;
}
