import type { CSSProperties } from "react";

/** Under each net's cone, at the water line, in hero art units (ERNAKULAM_HERO, 1184 × 504.69); the fish are drawn at 1.6×. */
const SPOTS: readonly (readonly [number, number])[] = [
  [474, 330],
  [752, 330],
  [957, 330],
];

/**
 * Three fish that leap out of the water once the nets are back up (art-fish-jump, delays in the theme).
 * Not in the Figma: drawn here at the user's request, flat fill with the ink outline like the rest of the hero.
 */
export function JumpingFish() {
  return SPOTS.map(([x, y], i) => (
    <g key={i} transform={`translate(${x} ${y}) scale(1.6)`}>
      <g
        data-last={i === SPOTS.length - 1 ? "" : undefined}
        className="origin-center animate-art-fish-jump fill-art-fish stroke-foreground transform-fill"
        style={{ "--fish-index": i } as CSSProperties}
        strokeWidth={2}
        strokeLinejoin="round"
      >
        <path d="M-12 0 L-21 -7 L-21 7 Z" />
        <path d="M-13 0 C-6 -9 8 -9 14 0 C8 9 -6 9 -13 0 Z" />
        <circle cx={7} cy={-2} r={1.4} className="fill-foreground" strokeWidth={0} />
      </g>
    </g>
  ));
}
