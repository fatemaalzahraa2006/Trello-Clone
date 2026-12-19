import { useCallback, useEffect, useLayoutEffect } from "react";

// Pinned lists stick to the left edge side by side, instead of on top of each other.
// Each pinned list gets a left offset equal to the width of the pinned lists before it.
export default function usePinnedOffsets(canvasRef) {
  const applyOffsets = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gap = parseFloat(getComputedStyle(canvas).columnGap) || 0;
    let left = 0;

    canvas
      .querySelectorAll(":scope > .sortable-list.is-pinned")
      .forEach((element) => {
        element.style.left = `${left}px`;
        left += element.offsetWidth + gap;
      });
  }, [canvasRef]);

  // Runs after every render, so pinning, unpinning, collapsing and adding
  // lists all update the offsets before the screen is painted.
  useLayoutEffect(() => {
    applyOffsets();
  });

  // Window size changes list widths on small screens
  useEffect(() => {
    window.addEventListener("resize", applyOffsets);
    return () => window.removeEventListener("resize", applyOffsets);
  }, [applyOffsets]);
}