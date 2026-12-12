import { useEffect, useRef } from "react";

const HEADLINE_TEXT = "Hi, I'm Randy!";
const BIO_TEXT = "I build software, rock climb, and play basketball.";
const DEFAULT_ACTION_TEXT = "Drag the ball to look around.";
const INITIAL_REVEAL_DELAY_MS = 100;
const MIN_REVEAL_GAP_MS = 8;
const REVEAL_GAP_VARIANCE_MS = 16;

interface HeroCopyProps {
  /** How to navigate this layout; mobile has no ball, so it passes its own. */
  actionText?: string;
  className?: string;
  onRevealComplete?: () => void;
}

interface RevealTextProps {
  text: string;
}

const RevealText: React.FC<RevealTextProps> = ({ text }) => {
  const words = text.split(" ");

  return (
    <span aria-hidden="true">
      {words.map((word, wordIndex) => (
        <span key={`${word}-${wordIndex}`}>
          <span className="hero-reveal-word">
            {Array.from(word).map((character, characterIndex) => (
              <span
                key={`${character}-${characterIndex}`}
                className="hero-reveal-character"
                data-hero-reveal-character
              >
                {character}
              </span>
            ))}
          </span>
          {wordIndex < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
};

const shuffleCharacters = (characters: HTMLElement[]): HTMLElement[] => {
  const shuffledCharacters = [...characters];

  for (let index = shuffledCharacters.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffledCharacters[index], shuffledCharacters[randomIndex]] = [
      shuffledCharacters[randomIndex],
      shuffledCharacters[index],
    ];
  }

  return shuffledCharacters;
};

/**
 * Reveals the primary hero statement in a shuffled character sequence.
 */
const HeroCopy: React.FC<HeroCopyProps> = ({
  actionText = DEFAULT_ACTION_TEXT,
  className = "",
  onRevealComplete,
}) => {
  const subtitleText = `${BIO_TEXT} ${actionText}`;
  const copyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const copyElement = copyRef.current;
    if (!copyElement) return;

    const characters = Array.from(
      copyElement.querySelectorAll<HTMLElement>("[data-hero-reveal-character]"),
    );

    characters.forEach((character) => {
      character.classList.remove("is-visible");
    });

    const shuffledCharacters = shuffleCharacters(characters);
    const revealSchedule = shuffledCharacters.map((character, index) => {
      const previousRevealTime = index === 0 ? INITIAL_REVEAL_DELAY_MS : 0;
      const randomGap =
        MIN_REVEAL_GAP_MS + Math.random() * REVEAL_GAP_VARIANCE_MS;

      return {
        character,
        revealAt: previousRevealTime + randomGap,
      };
    });

    for (let index = 1; index < revealSchedule.length; index += 1) {
      revealSchedule[index].revealAt += revealSchedule[index - 1].revealAt;
    }

    if (revealSchedule.length === 0) {
      onRevealComplete?.();
      return;
    }

    let animationFrameId = 0;
    let nextCharacterIndex = 0;
    let startTime: number | undefined;

    const revealCharacters = (timestamp: number) => {
      startTime ??= timestamp;
      const elapsedTime = timestamp - startTime;

      while (
        nextCharacterIndex < revealSchedule.length &&
        elapsedTime >= revealSchedule[nextCharacterIndex].revealAt
      ) {
        revealSchedule[nextCharacterIndex].character.classList.add(
          "is-visible",
        );
        nextCharacterIndex += 1;
      }

      if (nextCharacterIndex >= revealSchedule.length) {
        onRevealComplete?.();
        return;
      }

      animationFrameId = requestAnimationFrame(revealCharacters);
    };

    animationFrameId = requestAnimationFrame(revealCharacters);

    return () => cancelAnimationFrame(animationFrameId);
  }, [onRevealComplete]);

  return (
    <div ref={copyRef} className={`hero-copy ${className}`.trim()}>
      <h1 className="hero-headline" aria-label={HEADLINE_TEXT}>
        <RevealText text={HEADLINE_TEXT} />
      </h1>
      <p className="hero-subtitle" aria-label={subtitleText}>
        <RevealText text={subtitleText} />
      </p>
    </div>
  );
};

export default HeroCopy;
