import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  SimplePhysics,
  type ColliderRect,
  type PhysicsEntity,
} from "../physics/SimplePhysics";
import { getAboutGravityScale } from "../physics/aboutGravityZone";
import type { ColliderBoundsHandler } from "../hooks/useColliderBounds";
import { useWorldPan } from "../hooks/useWorldPan";
import { getProjectsLayout } from "./projects/projectsLayout";
import { useWorldStore } from "../state/useWorldStore";
import {
  BALL_RADIUS,
  type BallCoordinates,
  CAMERA_LERP,
  EXPERIENCE_SECTION_IDS,
  isExperienceSectionId,
  SECTION_SPACING_MULTIPLIER,
  SKILL_SECTION_SPACING_MULTIPLIER,
  type SectionId,
  SECTION_ORDER,
  WORLD_FLOOR_OFFSET,
} from "../typesConstants";
import Ball from "./Ball";
import { applyBallSpin } from "./ballSprite";
import { recordBallTravel, recordShot } from "../state/runStats";
import StarField from "./StarField";
import Intro from "../sections/Intro";
import About from "../sections/About";
import Experience from "../sections/Experience";
import Projects from "../sections/Projects";
import Contact from "../sections/Contact";
import Thanks from "../sections/Thanks";

import MassBlock from "./MassBlock";
import SkillColumn from "@/sections/SkillColumn";

/**
 * follow: the camera tracks the ball (default).
 * pan: the camera tracks wheel/keyboard input while the ball keeps simulating.
 */
type CameraMode = "follow" | "pan";

/** Idle time after the last pan input before the camera hands back to the ball. */
const PAN_SETTLE_MS = 700;
/** The ball counts as on screen if its center is at least this far inside an edge. */
const BALL_IN_VIEW_MARGIN_PX = 80;

// Skill categories for each SkillColumn
const LANGUAGE_SKILLS: readonly string[] = [
  "java",
  "typescript",
  "cpp",
  "c",
  "csharp",
  "python",
  "sql",
  "swift",
  "go",
];

const TOOL_SKILLS: readonly string[] = [
  "git",
  "docker",
  "aws",
  "supabase",
  "postman",
];

const FRAMEWORK_SKILLS: readonly string[] = [
  "springboot",
  "react",
  "nextjs",
  "nodejs",
  "django",
  "postgresql",
  "fastapi",
];

/**
 * Desktop world: owns the physics loop and camera, and positions every
 * section along one horizontal track.
 *
 * Per-frame motion (camera, ball, blocks) is written straight to the DOM.
 * This component must not subscribe to per-tick store values such as
 * `ballX`, or the whole world re-renders on every store update; sections
 * select their own derived values instead.
 */
const WorldCanvas: React.FC = () => {
  /* ====== PHYSICS AND LAUNCHING LOGIC VARIABLES ====== */
  // use useRef to persist between renders (retain values between renders and dont re-render when changed)
  const physicsRef = useRef<SimplePhysics | null>(null);
  // Mirrors physicsRef so a new engine re-renders the children bound to it
  const [physics, setPhysics] = useState<SimplePhysics | null>(null);
  const animationFrameRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(Date.now());

  // Ref for direct DOM manipulation of camera and ball (avoids re-renders)
  const worldContainerRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const liveBallPositionRef = useRef<BallCoordinates>({
    x: 0,
    y: window.innerHeight - WORLD_FLOOR_OFFSET - BALL_RADIUS,
  });
  const cameraXRef = useRef<number>(0);
  const cameraModeRef = useRef<CameraMode>("follow");
  const panTargetXRef = useRef<number>(0);
  const lastPanAtRef = useRef<number>(0);
  const maxCameraXRef = useRef<number>(0);
  // True while a pan source (rail drag) is held; blocks the hand-back to the ball
  const isPanHeldRef = useRef<boolean>(false);
  const lastStoreUpdateRef = useRef<number>(0);
  // Colliders in physics coordinates, kept so a rebuilt engine can be re-seeded
  const collidersRef = useRef<Map<string, ColliderRect>>(new Map());

  // Ref map for block DOM elements (for direct DOM manipulation)
  const blockRefsMap = useRef<Map<string, HTMLDivElement>>(new Map());

  // Force update state to trigger re-render when blocks spawn
  const [, forceUpdate] = useState({});

  /* ====== BALL POSITIONING AND CAMERA POSITION LOGIC VARIABLES ====== */
  const setBallPosition = useWorldStore((state) => state.setBallPosition);
  const setCameraX = useWorldStore((state) => state.setCameraX);
  const setFocusX = useWorldStore((state) => state.setFocusX);
  const setSections = useWorldStore((state) => state.setSections);
  const recordColliderHit = useWorldStore(
    (state) => state.recordColliderHit,
  );
  const [viewportWidth, setViewportWidth] = useState(window.innerWidth);
  const [viewportHeight, setViewportHeight] = useState(window.innerHeight);
  const viewportCenterX = viewportWidth / 2;

  /**
   * @brief Set up dynamic sections based on viewport width
   * @dependencies viewportWidth - recalculate on resize
   */
  const SECTION_SPACING: number = viewportWidth * SECTION_SPACING_MULTIPLIER; // Section spacing
  const SKILL_SECTION_SPACING: number =
    viewportWidth * SKILL_SECTION_SPACING_MULTIPLIER; // Smaller spacing for skill sections
  const dynamicSections = useMemo(() => {
    let x: number = 0;
    const map: Record<SectionId, { x: number }> = {} as Record<
      SectionId,
      { x: number }
    >; // Map section ids to x positions
    for (const id of SECTION_ORDER) {
      map[id] = { x };

      // Use smaller spacing for skill sections (languages, tools) so they're closer together
      if (id === "languages" || id === "tools") {
        x += SKILL_SECTION_SPACING;
      } else if (isExperienceSectionId(id)) {
        const checkpointIndex =
          EXPERIENCE_SECTION_IDS.indexOf(id);
        const isFinalCheckpoint =
          checkpointIndex === EXPERIENCE_SECTION_IDS.length - 1;

        x += isFinalCheckpoint
          ? SECTION_SPACING
          : viewportWidth;
      } else if (id === "projects") {
        // The showcase is wider than a normal section; reserve its full strip
        x += Math.max(
          SECTION_SPACING,
          getProjectsLayout(viewportWidth, viewportHeight).width,
        );
      } else {
        x += SECTION_SPACING;
      }
    }

    return map;
  }, [SECTION_SPACING, SKILL_SECTION_SPACING, viewportHeight, viewportWidth]);

  /**
   * @brief Initialize physics engine and run animation loop
   * @dependencies
   *  - viewportHeight
   *  - setCameraX
   *  - dynamicSections
   */
  useEffect(() => {
    // Bound world width by last section position or viewport width
    const worldWidth: number =
      Object.values(dynamicSections).at(-1)?.x ?? viewportWidth;

    // Initialize physics engine
    const engine = new SimplePhysics(
      0, // start ballX
      viewportHeight - WORLD_FLOOR_OFFSET - BALL_RADIUS,
      BALL_RADIUS, // ball radius
      worldWidth + 400, // ending world position
      viewportHeight - WORLD_FLOOR_OFFSET, // floor collision plane
      viewportCenterX, // center of viewpointX
    );
    engine.onColliderCollision = recordColliderHit;
    engine.setColliders(Array.from(collidersRef.current.values()));
    physicsRef.current = engine;
    setPhysics(engine);
    maxCameraXRef.current = dynamicSections.thanks.x;
    cameraModeRef.current = "follow"; // A rebuilt engine restarts the ball at x = 0

    // Camera initial position x
    let currentCameraX: number = viewportCenterX;

    // Set initial ball position immediately (before first animation frame)
    // This prevents the ball from briefly appearing at (0,0)
    if (ballRef.current) {
      const initialBallScreenX = 0 + viewportCenterX - currentCameraX;
      const initialBallTop =
        viewportHeight - WORLD_FLOOR_OFFSET - BALL_RADIUS * 2;
      ballRef.current.style.transform = `translate3d(${initialBallScreenX - BALL_RADIUS}px, ${initialBallTop}px, 0)`;
    }

    // Physics/animation loop - using rAF timestamp for frame-rate independent physics
    const update = (now: number): void => {
      // Delta time in seconds, capped at 50ms to prevent physics explosion after tab pause
      const dt: number = Math.min((now - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = now;

      if (physicsRef.current) {
        physicsRef.current.setBallGravityScale(
          getAboutGravityScale(
            physicsRef.current.body.x,
            dynamicSections.about.x,
            viewportWidth,
          ),
        );
        physicsRef.current.update(dt); // Update position/physics of ball

        const pos: PhysicsEntity = physicsRef.current.body; // Get new position of ball
        recordBallTravel(
          Math.hypot(
            pos.x - liveBallPositionRef.current.x,
            pos.y - liveBallPositionRef.current.y,
          ),
        );
        liveBallPositionRef.current.x = pos.x;
        liveBallPositionRef.current.y = pos.y;

        // Pan settled: hand the camera back to the ball. If the ball is off
        // screen, drop it in from the top where the viewer stopped instead of
        // dragging the camera all the way back to it.
        if (
          cameraModeRef.current === "pan" &&
          !isPanHeldRef.current &&
          now - lastPanAtRef.current > PAN_SETTLE_MS
        ) {
          const isBallInView =
            Math.abs(pos.x - cameraXRef.current) <
            viewportCenterX - BALL_IN_VIEW_MARGIN_PX;
          if (!isBallInView) {
            physicsRef.current.setPosition(cameraXRef.current, BALL_RADIUS);
          }
          cameraModeRef.current = "follow";
        }

        const isPanning = cameraModeRef.current === "pan";
        const targetCameraX: number = isPanning ? panTargetXRef.current : pos.x;

        // Time-based lerp: convert per-frame 0.18 to per-second equivalent
        // This keeps camera tracking consistent across frame rates
        const cameraLerp = 1 - Math.pow(1 - CAMERA_LERP, dt * 60);
        currentCameraX += (targetCameraX - currentCameraX) * cameraLerp;
        const clampedCameraX: number = Math.max(
          0,
          Math.min(currentCameraX, dynamicSections.thanks.x),
        );

        // Store in ref for direct DOM manipulation
        cameraXRef.current = clampedCameraX;

        // Direct DOM manipulation - bypasses React re-renders for smooth animation
        // Using translate3d forces GPU compositing for smoother rendering
        if (worldContainerRef.current) {
          worldContainerRef.current.style.transform = `translate3d(${-clampedCameraX}px, 0, 0)`;
        }

        // Update ball position directly via DOM using translate3d (GPU-accelerated)
        if (ballRef.current) {
          const ballScreenX = pos.x + viewportCenterX - clampedCameraX;
          ballRef.current.style.transform = `translate3d(${ballScreenX - BALL_RADIUS}px, ${pos.y - BALL_RADIUS}px, 0)`;
          applyBallSpin(ballRef.current, pos.x, BALL_RADIUS);
        }

        // Update block positions directly via DOM (60fps smooth animation)
        physicsRef.current.blocks.forEach((block) => {
          const blockEl = blockRefsMap.current.get(block.id);
          if (blockEl) {
            const screenX =
              block.x + viewportCenterX - clampedCameraX - block.width! / 2;
            const screenY = block.y - block.height! / 2;
            blockEl.style.transform = `translate3d(${screenX}px, ${screenY}px, 0)`;
          }
        });

        // Update Zustand store less frequently (every 50ms) for components that need it
        if (now - lastStoreUpdateRef.current > 50) {
          lastStoreUpdateRef.current = now;
          setBallPosition(pos.x, pos.y);
          setCameraX(clampedCameraX);
          setFocusX(isPanning ? clampedCameraX : pos.x);
        }
      }

      animationFrameRef.current = requestAnimationFrame(update);
    };

    // Initialize lastTimeRef and start the loop with rAF timestamp
    lastTimeRef.current = performance.now();
    animationFrameRef.current = requestAnimationFrame(update);

    // Cleanup on unmount & cancel animation frame
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [
    dynamicSections,
    recordColliderHit,
    setBallPosition,
    setCameraX,
    setFocusX,
    viewportCenterX,
    viewportHeight,
    viewportWidth,
  ]);

  /**
   * @brief Update sections in zustand store when dynamicSections change
   * @dependencies dynamicSections, setSections
   */
  useEffect(() => {
    setSections(dynamicSections);
  }, [dynamicSections, setSections]);

  /**
   * @brief Point the pan camera at a world x. The first pan starts from
   * wherever the camera is, so taking control never jumps.
   */
  const panCameraTo = useCallback((targetX: number) => {
    if (cameraModeRef.current === "follow") {
      cameraModeRef.current = "pan";
      panTargetXRef.current = cameraXRef.current;
    }
    panTargetXRef.current = Math.max(
      0,
      Math.min(targetX, maxCameraXRef.current),
    );
    lastPanAtRef.current = performance.now();
  }, []);

  /**
   * @brief Apply store-driven camera commands: navbar jumps move the physics
   * ball, pan requests (footer rail) move the pan camera.
   * Subscribes outside React so per-tick position updates never re-render.
   */
  useEffect(
    () =>
      useWorldStore.subscribe((state, previous) => {
        if (state.panRequest && state.panRequest !== previous.panRequest) {
          isPanHeldRef.current = state.panRequest.isHeld;
          panCameraTo(state.panRequest.x);
        }

        const isNewJump =
          state.isJumping &&
          (!previous.isJumping ||
            state.ballX !== previous.ballX ||
            state.ballY !== previous.ballY);
        if (isNewJump) {
          cameraModeRef.current = "follow";
          physicsRef.current?.setPosition(state.ballX, state.ballY);
        }
      }),
    [panCameraTo],
  );

  /**
   * @brief Update viewport dimensions and physics world height on window resize
   * @dependencies none
   */
  useEffect(() => {
    const handleResize = () => {
      setViewportWidth(window.innerWidth);
      setViewportHeight(window.innerHeight);
      if (physicsRef.current) {
        physicsRef.current.worldHeight =
          window.innerHeight - WORLD_FLOOR_OFFSET;
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize); // Cleanup
  }, []);

  /**
   * @brief Convert a collider's screen rect to physics coordinates and apply
   * it, or remove the collider when the rect is null.
   * cameraXRef changes in the same frame as the world transform, so any
   * measurement pairs a rect with the camera offset that produced it.
   * Recreated when viewportCenterX changes so sections re-report.
   */
  const handleColliderBounds = useCallback<ColliderBoundsHandler>(
    (title, screenRect) => {
      if (screenRect) {
        const screenToPhysicsX = cameraXRef.current - viewportCenterX;
        collidersRef.current.set(title, {
          id: title,
          leftX: screenRect.left + screenToPhysicsX,
          rightX: screenRect.right + screenToPhysicsX,
          topY: screenRect.top,
          bottomY: screenRect.bottom,
        });
      } else {
        collidersRef.current.delete(title);
      }
      physicsRef.current?.setColliders(
        Array.from(collidersRef.current.values()),
      );
    },
    [viewportCenterX],
  );

  /**
   * @brief Handle launch event from Ball component
   * @dependencies none
   */
  const handleLaunch = useCallback((vx: number, vy: number) => {
    cameraModeRef.current = "follow";
    isPanHeldRef.current = false;
    physicsRef.current?.setVelocity(vx, vy);
    if (vx !== 0 || vy !== 0) recordShot();
  }, []);

  /** @brief Pan the camera by a relative amount from wheel/keyboard input. */
  const handlePan = useCallback(
    (deltaPx: number) => {
      const fromX =
        cameraModeRef.current === "pan"
          ? panTargetXRef.current
          : cameraXRef.current;
      panCameraTo(fromX + deltaPx);
    },
    [panCameraTo],
  );

  useWorldPan(handlePan);

  // Callback to force re-render when blocks spawn
  const handleSpawn = useCallback(() => {
    forceUpdate({});
  }, []);

  if (!physics) return null; // Edge case - wait for physics to initialize

  return (
    <div className="fixed inset-0 overflow-hidden">
      {/* World container with camera transform - using direct DOM manipulation for smooth animation */}
      <div
        ref={worldContainerRef}
        className="absolute inset-0"
        style={{ willChange: "transform" }}
      >
        {/* Starfield background */}
        <StarField
          worldWidth={physics.worldWidth}
          viewportHeight={viewportHeight}
        />

        <Intro
          ballPositionRef={liveBallPositionRef}
          centerX={dynamicSections.intro.x}
          viewportCenterX={viewportCenterX}
        />

        <About
          centerX={dynamicSections.about.x}
          ballPositionRef={liveBallPositionRef}
          viewportCenterX={viewportCenterX}
        />

        <Experience
          ballPositionRef={liveBallPositionRef}
          centerX={dynamicSections.experience.x}
          viewportWidth={viewportWidth}
          onBoundsChange={handleColliderBounds}
        />

        <Projects
          centerX={dynamicSections.projects.x}
          viewportWidth={viewportWidth}
          viewportHeight={viewportHeight}
          onBoundsChange={handleColliderBounds}
        />

        <SkillColumn
          centerX={dynamicSections.languages.x}
          title="LANGUAGES"
          skills={LANGUAGE_SKILLS}
          physics={physics}
          onSpawn={handleSpawn}
        />

        <SkillColumn
          centerX={dynamicSections.tools.x}
          title="DEVELOPER TOOLS"
          skills={TOOL_SKILLS}
          physics={physics}
          onSpawn={handleSpawn}
        />

        <SkillColumn
          centerX={dynamicSections.frameworks.x}
          title="FRAMEWORKS"
          skills={FRAMEWORK_SKILLS}
          physics={physics}
          onSpawn={handleSpawn}
          showArrow={false}
        />

        <Contact
          centerX={dynamicSections.contact.x}
          onBoundsChange={handleColliderBounds}
        />

        <Thanks
          centerX={dynamicSections.thanks.x}
          viewportWidth={viewportWidth}
        />
      </div>

      <div
        className="world-floor-line"
        style={{ bottom: `${WORLD_FLOOR_OFFSET}px` }}
        aria-hidden="true"
      />

      {/* Block masses - using direct DOM manipulation for smooth 60fps animation */}
      {physics.blocks.map((block) => (
        <MassBlock
          key={block.id}
          entity={block}
          blockRef={(el) => {
            if (el) {
              blockRefsMap.current.set(block.id, el);
            } else {
              blockRefsMap.current.delete(block.id);
            }
          }}
        />
      ))}

      {/* Ball */}
      <Ball
        physics={physics}
        aimStore={useWorldStore}
        onLaunch={handleLaunch}
        ballRef={ballRef}
      />
    </div>
  );
};

export default WorldCanvas;
