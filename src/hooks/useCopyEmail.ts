import { useEffect, useRef, useState } from "react";

const COPIED_RESET_MS = 2000;

/**
 * Copies an email address to the clipboard, falling back to a mailto link
 * when the clipboard is blocked.
 *
 * @returns Whether the address was just copied, and the copy action.
 */
export function useCopyEmail(email: string): [boolean, () => Promise<void>] {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resetTimerRef.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      window.location.href = `mailto:${email}`;
      return;
    }
    setCopied(true);
    window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = window.setTimeout(
      () => setCopied(false),
      COPIED_RESET_MS,
    );
  };

  return [copied, copy];
}
