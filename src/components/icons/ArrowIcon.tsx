import type { IconProps } from "./icons.types";

/** Figma Icon/arrow (564:8222). Draws in the current text colour. */
export function ArrowIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" {...props}>
      <path
        d="M5 12H18M13 6L19 12L13 18"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
