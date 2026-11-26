/**
 * 404 scene (no Figma frame): "4 [lens] 4" — the magnifier's lens is the zero and holds a small assembly building;
 * below, a wide assembly building on steps, with paper records drifting up (one marked "?").
 * Civic, not partisan: no party symbol, flag, person or State Emblem. Theme tokens only (fill-* / stroke-* classes);
 * strokes 2.5, round caps, flat fills — as the Figma icon set. Motion only with motion-safe:.
 */
export function NotFoundIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 480 310"
      className={`h-auto w-full ${className}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Shadow under the building: a slow pulse */}
      <ellipse cx="240" cy="298" rx="204" ry="8" className="origin-center fill-track [transform-box:fill-box] motion-safe:animate-shadow" />

      {/* Paper records drifting up */}
      <g className="origin-center [transform-box:fill-box] motion-safe:animate-float">
        <path d="M30 150a3 3 0 0 1 3-3h16l8 8v26a3 3 0 0 1-3 3H33a3 3 0 0 1-3-3z" className="fill-surface stroke-ink" strokeWidth="2.5" transform="rotate(-8 43 166)" />
        <path d="M36 160h12M36 167h14M36 174h9" className="stroke-cream-500" strokeWidth="2.5" transform="rotate(-8 43 166)" />
      </g>
      <g className="origin-center [transform-box:fill-box] motion-safe:animate-float motion-safe:[animation-delay:-2s]">
        <path d="M420 104a3 3 0 0 1 3-3h20l9 9v32a3 3 0 0 1-3 3h-26a3 3 0 0 1-3-3z" className="fill-surface stroke-ink" strokeWidth="2.5" transform="rotate(7 436 123)" />
        <text x="436" y="131" textAnchor="middle" className="font-latin fill-label text-[20px] font-extrabold" transform="rotate(7 436 123)">
          ?
        </text>
      </g>
      <g className="origin-center [transform-box:fill-box] motion-safe:animate-float motion-safe:[animation-delay:-4s]">
        <path d="M404 30a3 3 0 0 1 3-3h12l6 6v18a3 3 0 0 1-3 3h-15a3 3 0 0 1-3-3z" className="fill-surface stroke-ink" strokeWidth="2.5" transform="rotate(-5 414 40)" />
      </g>

      {/* The two 4s */}
      <text x="108" y="160" textAnchor="middle" className="font-latin fill-ink text-[150px] font-extrabold">
        4
      </text>
      <text x="372" y="160" textAnchor="middle" className="font-latin fill-ink text-[150px] font-extrabold">
        4
      </text>

      {/* Magnifier = the zero. It glides only within the gap between the 4s, so it never covers them. */}
      <g className="origin-center [transform-box:fill-box] motion-safe:animate-scan">
        <path d="M276 145l27 27" className="stroke-label" strokeWidth="14" />
        <circle cx="240" cy="109" r="50" className="fill-surface stroke-label" strokeWidth="9" />
        {/* Small assembly building inside the lens: dome, pediment, four columns, steps */}
        <path d="M228 98a12 12 0 0 1 24 0z" className="fill-page stroke-label" strokeWidth="2" />
        <path d="M240 86v-5" className="stroke-label" strokeWidth="2" />
        <path d="M214 109l26-11 26 11z" className="fill-page stroke-label" strokeWidth="2" />
        <rect x="214" y="109" width="52" height="5" rx="1.5" className="fill-surface stroke-label" strokeWidth="2" />
        <path d="M220 114v16M233 114v16M247 114v16M260 114v16" className="stroke-label" strokeWidth="3" />
        <rect x="210" y="130" width="60" height="6" rx="2" className="fill-surface stroke-label" strokeWidth="2" />
        <path d="M222 84a26 26 0 0 1 16-16" className="stroke-cream-500" strokeWidth="3" />
      </g>

      {/* Assembly building on its steps (the ground) */}
      <path d="M92 216l148-32 148 32z" className="fill-page stroke-ink" strokeWidth="2.5" />
      <rect x="92" y="216" width="296" height="12" rx="3" className="fill-surface stroke-ink" strokeWidth="2.5" />
      <g className="fill-surface stroke-ink" strokeWidth="2.5">
        <rect x="110" y="228" width="12" height="36" rx="2" />
        <rect x="146" y="228" width="12" height="36" rx="2" />
        <rect x="182" y="228" width="12" height="36" rx="2" />
        <rect x="218" y="228" width="12" height="36" rx="2" />
        <rect x="250" y="228" width="12" height="36" rx="2" />
        <rect x="286" y="228" width="12" height="36" rx="2" />
        <rect x="322" y="228" width="12" height="36" rx="2" />
        <rect x="358" y="228" width="12" height="36" rx="2" />
      </g>
      <rect x="92" y="264" width="296" height="8" rx="3" className="fill-surface stroke-ink" strokeWidth="2.5" />
      <rect x="76" y="272" width="328" height="8" rx="3" className="fill-cream-500 stroke-ink" strokeWidth="2.5" />
      <rect x="60" y="280" width="360" height="10" rx="3" className="fill-surface stroke-ink" strokeWidth="2.5" />
    </svg>
  );
}
