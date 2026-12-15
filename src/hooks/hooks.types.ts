export type TypingOptions = {
  /** Milliseconds per typed character. */
  typeMs?: number;
  /** Milliseconds per deleted character. */
  deleteMs?: number;
  /** Milliseconds the full text stays before it is deleted. */
  holdMs?: number;
};
