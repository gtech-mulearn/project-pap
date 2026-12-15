import type { IconProps } from "./icons.types";

/** Figma Icon/pin (564:8198): gold pin, ink outline. */
export function PinIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" {...props}>
      <g transform="translate(-32 -32)">
        <path
          d="M44 54C44 54 51 46.8 51 41.8C51 39.9433 50.2625 38.1628 48.9497 36.8501C47.637 35.5373 45.8565 34.8 44 34.8C42.1435 34.8 40.363 35.5373 39.0503 36.8501C37.7375 38.1628 37 39.9433 37 41.8C37 46.8 44 54 44 54Z"
          className="fill-icon-accent stroke-foreground"
          strokeWidth={2}
        />
        <path
          d="M44 44.4C45.4359 44.4 46.6 43.2361 46.6 41.8C46.6 40.3643 45.4359 39.2 44 39.2C42.5641 39.2 41.4 40.3643 41.4 41.8C41.4 43.2361 42.5641 44.4 44 44.4Z"
          className="fill-foreground"
        />
      </g>
    </svg>
  );
}
