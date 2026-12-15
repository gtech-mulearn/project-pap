import type { IconProps } from "./icons.types";

/** Figma Icon/brand (564:8219): a records box on a gold-lined base. */
export function BrandIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" {...props}>
      <g transform="translate(-312 -32)">
        <path
          d="M328.235 33.4121H319.765C316.256 33.4121 313.412 36.2564 313.412 39.7651V48.2356C313.412 51.7443 316.256 54.5886 319.765 54.5886H328.235C331.744 54.5886 334.588 51.7443 334.588 48.2356V39.7651C334.588 36.2564 331.744 33.4121 328.235 33.4121Z"
          className="fill-secondary stroke-foreground"
          strokeWidth={1.76471}
        />
        <path d="M317.647 47.5293H330.353M317.647 49.9999H330.353" className="stroke-icon-accent" strokeWidth={1.76471} />
        <path
          d="M319.765 44.7061V39.0591L324 36.9414L328.235 39.0591V44.7061"
          className="stroke-foreground"
          strokeWidth={1.55294}
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
