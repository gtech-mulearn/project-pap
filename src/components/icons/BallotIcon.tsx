import type { IconProps } from "./icons.types";

/** Figma span.ic on the Lok Sabha row: a ballot box (drawn on the 38px chip grid). */
export function BallotIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 38 38" fill="none" aria-hidden="true" focusable="false" {...props}>
      <path
        d="M24 15H14C12.8954 15 12 15.8954 12 17V23C12 24.1046 12.8954 25 14 25H24C25.1046 25 26 24.1046 26 23V17C26 15.8954 25.1046 15 24 15Z"
        strokeWidth={1.6}
        className="fill-glance stroke-foreground"
      />
      <path d="M15 15V13H23V15M16 20H22" strokeWidth={1.6} strokeLinecap="round" className="stroke-foreground" />
    </svg>
  );
}
