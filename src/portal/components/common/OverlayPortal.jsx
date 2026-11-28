import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * OverlayPortal renders its children directly into document.body.
 * This guarantees that fixed overlays (modals, dialogs, drawers) are NEVER trapped
 * inside page-content containing blocks created by CSS transform, filter, will-change,
 * perspective, or overflow rules on parent containers.
 */
export default function OverlayPortal({ children }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  if (!mounted || typeof document === "undefined") {
    return null;
  }

  return createPortal(children, document.body);
}
