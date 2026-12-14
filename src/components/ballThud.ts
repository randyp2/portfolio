import thudSound from "../assets/ball-thud.mp3";

/**
 * The ball's bounce sound, played through Web Audio. Rewinding and replaying
 * an <audio> element on every bounce stalls the main thread on phones
 * (notably iOS Safari); a decoded buffer plays on the audio thread instead.
 *
 * Browsers only allow audio after a user gesture, so `unlockBallThud` must
 * run inside one (the first touch on the ball). Bounces before that are silent.
 */

let context: AudioContext | null = null;
let buffer: AudioBuffer | null = null;

const loadBuffer = async (audio: AudioContext): Promise<void> => {
  const response = await fetch(thudSound);
  buffer = await audio.decodeAudioData(await response.arrayBuffer());
};

/** Creates or resumes the audio context and starts decoding the sound. Call from a user gesture. */
export function unlockBallThud(): void {
  if (!context) {
    context = new AudioContext();
    loadBuffer(context).catch((error: unknown) => {
      console.warn("Ball sound failed to load:", error);
    });
  }
  if (context.state === "suspended") void context.resume();
}

/** Plays one thud at `volume` (0..1). A no-op until unlocked and decoded. */
export function playBallThud(volume: number): void {
  if (!context || !buffer || context.state !== "running") return;
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  gain.gain.value = volume;
  source.connect(gain).connect(context.destination);
  source.start();
}
