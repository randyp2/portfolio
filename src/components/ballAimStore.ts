import type { StoreApi } from "zustand";
import { createStore } from "zustand/vanilla";
import { calculateBallLaunch, type BallLaunch } from "../physics/ballLaunch";
import type { BallCoordinates } from "../typesConstants";

/**
 * The aiming state one ball needs. The world store already has this shape,
 * so the world ball passes `useWorldStore`; other balls (e.g. the project
 * article's) get their own store from `createBallAimStore`.
 */
export interface BallAimState {
  ballLaunch: BallLaunch | null;
  /** Live ball y in that ball's physics space, read by the scratch notes. */
  ballY: number;
  /** When true, the ball cannot be aimed. */
  isLightboxOpen: boolean;
  setBallPull: (offset: BallCoordinates | null) => void;
}

/** Read-only view a ball subscribes to; any store with BallAimState's fields fits. */
export type BallAimStore = Pick<
  StoreApi<BallAimState>,
  "getState" | "getInitialState" | "subscribe"
>;

/** A standalone aim store, with the same pull handling as the world store. */
export const createBallAimStore = (initialBallY: number) =>
  createStore<BallAimState>()((set, get) => ({
    ballLaunch: null,
    ballY: initialBallY,
    isLightboxOpen: false,
    setBallPull: (offset) => {
      const currentLaunch = get().ballLaunch;
      if (!offset || (offset.x === 0 && offset.y === 0)) {
        if (currentLaunch) set({ ballLaunch: null });
        return;
      }
      if (
        currentLaunch?.offset.x === offset.x &&
        currentLaunch.offset.y === offset.y
      ) {
        return;
      }
      set({ ballLaunch: calculateBallLaunch(offset) });
    },
  }));
