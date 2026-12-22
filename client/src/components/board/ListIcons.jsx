const svgProps = {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

// Arrows pointing inward: collapse the list
export function CollapseIcon() {
  return (
    <svg {...svgProps}>
      <path d="M3 12h7m0 0-3-3m3 3-3 3M21 12h-7m0 0 3-3m-3 3 3 3" />
    </svg>
  );
}

// Arrows pointing outward: expand the list
export function ExpandIcon() {
  return (
    <svg {...svgProps}>
      <path d="M10 12H3m0 0 3-3m-3 3 3 3M14 12h7m0 0-3-3m3 3-3 3" />
    </svg>
  );
}

// A small pin, shown on the pinned list
export function PinIcon() {
  return (
    <svg {...svgProps}>
      <path d="M12 17v5M9 3h6l-1 6 4 4H6l4-4-1-6z" />
    </svg>
  );
}