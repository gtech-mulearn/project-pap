/**
 * Splits text into what a reader sees as single letters (grapheme clusters).
 * Malayalam letters are built from several code points; this never cuts one in half.
 */
export function graphemes(text: string): string[] {
  return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);
}
