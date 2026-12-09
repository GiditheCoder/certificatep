import { useCallback, useEffect, useState } from "react";

/** "MM:SS" for a number of seconds. */
export const formatCountdown = (seconds: number): string => {
  const safe = Math.max(0, Math.floor(seconds));
  const pad = (value: number) => String(value).padStart(2, "0");
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  // "2:51:21" past an hour (a bank-transfer account lasts hours), "04:59" under it.
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(safe % 60)}` : `${pad(minutes)}:${pad(safe % 60)}`;
};

/**
 * Counts down once per second while `running` is true.
 * `restart()` resets to the initial duration (or a new one).
 */
export const useCountdown = (initialSeconds: number, { running = true }: { running?: boolean } = {}) => {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  useEffect(() => {
    if (!running || secondsLeft <= 0) return undefined;
    const timer = window.setTimeout(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [running, secondsLeft]);

  const restart = useCallback((seconds: number = initialSeconds) => setSecondsLeft(seconds), [initialSeconds]);
  const stop = useCallback(() => setSecondsLeft(0), []);

  return {
    secondsLeft,
    expired: secondsLeft <= 0,
    formatted: formatCountdown(secondsLeft),
    /** 0 → 1 as time runs out. */
    progress: initialSeconds > 0 ? (initialSeconds - secondsLeft) / initialSeconds : 1,
    restart,
    stop,
  };
};
