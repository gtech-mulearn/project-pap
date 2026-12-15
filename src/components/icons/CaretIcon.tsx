import type { IconProps } from "./icons.types";

/** Figma button.tbtn i: the small filled caret of the term pill. */
export function CaretIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 8 5" aria-hidden="true" focusable="false" {...props}>
      <path d="M0.4667 0.4667H7.4666L3.9667 4.2583Z" className="fill-foreground" />
    </svg>
  );
}
