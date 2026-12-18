import { Fragment } from "react";
import { graphemes } from "@/lib/text";
import type { BounceLettersProps } from "./effects.types";

/**
 * Text whose letters bounce, with a small tilt, one at a time under the cursor.
 * Each word stays on one line unless it is wider than the line; letters move by transform only, so the layout never shifts.
 * Screen readers read the whole text from aria-label; the letter spans are hidden from them.
 */
export function BounceLetters({ text, as: Tag = "span", className }: BounceLettersProps) {
  return (
    <Tag aria-label={text} className={className}>
      {text.split(" ").map((word, w) => (
        <Fragment key={w}>
          {w > 0 && " "}
          {/* flex-wrap: a word wider than the line (a long Malayalam word on a phone) breaks between letters, not off screen */}
          <span aria-hidden="true" className="inline-flex max-w-full flex-wrap">
            {graphemes(word).map((letter, l) => (
              <span key={l} data-letter className="inline-block origin-bottom hover:animate-letter-bounce">
                {letter}
              </span>
            ))}
          </span>
        </Fragment>
      ))}
    </Tag>
  );
}
