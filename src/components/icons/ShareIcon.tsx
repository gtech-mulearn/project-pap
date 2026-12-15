import type { IconProps } from "./icons.types";

/** Figma Icon/share (558:8052), from needed/icons/share.svg. Ink stroke, gold arrow head. */
export function ShareIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" {...props}>
      <path
        d="M5 12.5v5.7A1.8 1.8 0 0 0 6.8 20h10.4a1.8 1.8 0 0 0 1.8-1.8v-5.7"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12 15.2V6.4" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" />
      <path
        d="M7.5 8.7 12 3.6l4.5 5.1z"
        className="fill-icon-accent"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </svg>
  );
}
