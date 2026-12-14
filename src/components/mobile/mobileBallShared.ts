/** Height of the fixed dock at the bottom of the screen; its top edge is the ball's floor. */
export const MOBILE_DOCK_HEIGHT_PX = 52;

/** Elements with this attribute are colliders for the mobile ball; the value is the collider id. */
export const MOBILE_COLLIDER_ATTRIBUTE = "data-collider-id";

/**
 * Marks a text collider that should hug its words: each rendered line becomes
 * its own rect, instead of the element's full-width block box.
 */
export const MOBILE_COLLIDER_TEXT_ATTRIBUTE = "data-collider-text";

/**
 * Marks a sensor collider: the ball reports a hit when it touches one but
 * flies straight through. For full-width elements, which on a vertical page
 * would otherwise be shelves the ball can never fall past.
 */
export const MOBILE_COLLIDER_SENSOR_ATTRIBUTE = "data-collider-sensor";

export const MOBILE_BALL_SELECTOR = ".mobile-ball-layer .portfolio-ball";

type HitListener = (colliderId: string) => void;

const hitListeners = new Set<HitListener>();

/** Subscribes to the mobile ball touching a collider; returns the unsubscribe. */
export const onMobileBallHit = (listener: HitListener): (() => void) => {
  hitListeners.add(listener);
  return () => {
    hitListeners.delete(listener);
  };
};

export const emitMobileBallHit = (colliderId: string): void => {
  hitListeners.forEach((listener) => listener(colliderId));
};
