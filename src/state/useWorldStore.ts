import { create } from "zustand";
import { calculateBallLaunch, type BallLaunch } from "../physics/ballLaunch";
import { type BallCoordinates, type SectionId } from "../typesConstants";

/** Latest collider impact; `sequence` increments so repeat hits on one collider still notify. */
export interface ColliderHit {
    title: string;
    sequence: number;
}

/**
 * Camera pan requested by UI outside the world, such as the footer rail.
 * `isHeld` keeps the camera from handing back to the ball until released.
 */
export interface PanRequest {
    x: number;
    isHeld: boolean;
}

interface WorldState {
    ballX: number;
    ballY: number;
    cameraX: number;
    /** World x that section fades track: the ball, or the camera while panning. */
    focusX: number;
    isJumping: boolean;
    isLightboxOpen: boolean;
    ballLaunch: BallLaunch | null;
    lastColliderHit: ColliderHit | null;
    panRequest: PanRequest | null;
    sections: Record<SectionId, { x: number }>;

    // Actions
    setBallPosition: (x: number, y: number) => void;
    setCameraX: (x: number) => void;
    setFocusX: (x: number) => void;
    setSections: (sections: Record<SectionId, { x: number }>) => void;
    setLightboxOpen: (isOpen: boolean) => void;
    setBallPull: (offset: BallCoordinates | null) => void;
    recordColliderHit: (title: string) => void;
    requestPan: (x: number, isHeld: boolean) => void;
    reset: () => void;
    jumpTo: (section: SectionId) => void;
}
  
export const useWorldStore = create<WorldState>((set, get) => ({
    ballX: 100,
    ballY: window.innerHeight - 100,
    cameraX: 0,
    focusX: 100,
    isJumping: false,
    isLightboxOpen: false,
    ballLaunch: null,
    lastColliderHit: null,
    panRequest: null,
    sections: {
        intro: { x: 0 },
        about: { x: 0 },
        experience: { x: 0 },
        "experience-unlv-tutor": { x: 0 },
        "experience-crj": { x: 0 },
        "experience-stars": { x: 0 },
        "experience-jt4": { x: 0 },
        "experience-wolverine": { x: 0 },
        projects: { x: 0 },
        languages: { x: 0 },
        systems: { x: 0 },
        tools: { x: 0 },
        frameworks: { x: 0 },
        contact: { x: 0 },
        thanks: { x: 0 },
    },
    setBallPosition: (x, y) => set({ ballX: x, ballY: y, isJumping: false }),
    setCameraX: (x) => set({ cameraX: x }),
    setFocusX: (x) => set({ focusX: x }),
    setSections: (sections: Record<SectionId, { x: number }>) => set({ sections }),
    setLightboxOpen: (isOpen: boolean) => set({ isLightboxOpen: isOpen }),
    setBallPull: (offset) => {
        const currentLaunch = get().ballLaunch;
        if (!offset || (offset.x === 0 && offset.y === 0)) {
            if (currentLaunch) set({ ballLaunch: null });
            return;
        }
        if (currentLaunch?.offset.x === offset.x && currentLaunch.offset.y === offset.y) return;
        set({ ballLaunch: calculateBallLaunch(offset) });
    },
    requestPan: (x: number, isHeld: boolean) => set({ panRequest: { x, isHeld } }),
    recordColliderHit: (title: string) => set((state) => ({
        lastColliderHit: {
            title,
            sequence: (state.lastColliderHit?.sequence ?? 0) + 1,
        },
    })),
    reset: () => set({ ballX: 0, ballY: window.innerHeight - 100, cameraX: 0, isJumping: true }),
    jumpTo: (section) => {
        const { sections } = get(); // Get sections of current state
        // const targetX: number = SECTION_X[section];
        const targetX: number = sections[section]?.x ?? 0;
        console.log(targetX);
        const ballOffset: number = 100;
        // set({ cameraX: targetX, ballX: targetX + 100, ballY: window.innerHeight - 100 });
        // set({ isJumping: true }); // Indicate move done through navbar
        set({
            ballX: targetX - ballOffset,
            ballY: window.innerHeight - 100,
            cameraX: targetX - ballOffset, // Keep camera following ball
            isJumping: true
          });
    },
}));
