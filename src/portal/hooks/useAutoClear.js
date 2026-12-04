import { useEffect } from "react";

/** Clears a success or error message 7 seconds after it appears. */
export function useAutoClear(message, clear) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(clear, 7000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new message restarts the clock
  }, [message]);
}
