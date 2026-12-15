import type { IconProps } from "./icons.types";

/** Figma span.ic on the corporation row: a civic building (drawn on the 38px chip grid). */
export function CorporationIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 38 38" fill="none" aria-hidden="true" focusable="false" {...props}>
      <path d="M12 17L19 13L26 17H12Z" strokeWidth={1.6} strokeLinejoin="round" className="fill-icon-accent stroke-foreground" />
      <path d="M14 18V24M19 18V24M24 18V24M12 25H26" strokeWidth={1.6} strokeLinecap="round" className="stroke-foreground" />
    </svg>
  );
}
