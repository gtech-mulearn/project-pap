/** Said before a name, not part of it: "Adv. P. L. Babu" is P. L. Babu. */
const TITLES = new Set(["adv", "advocate", "dr", "prof", "shri", "sri", "smt", "അഡ്വ", "അഡ്വക്കേറ്റ്", "ഡോ", "പ്രൊഫ", "ശ്രീ", "ശ്രീമതി"]);

/**
 * A word's first letter with all that is written on it: "സ" of "സതീശൻ", but "ശ്രീ" of "ശ്രീധരൻ". A pattern and not
 * graphemes(): older browsers split a joined letter there, and the server and the page must agree.
 */
const FIRST_LETTER = /\p{L}(?:\u0D4D[\u200C\u200D]?\p{L})*\p{M}*/u;

/**
 * Avatar initials: the first letters of the first and last words ("V.E Abdul Gafoor" → "VG"), or of the only one.
 * Titles before the name and other names in brackets are left out. Empty when there is no name.
 * Both languages use the English name, so a person looks the same on both. One with only a Malayalam name gets its first
 * letter: two, with their vowel signs, are wider than the circle (#237).
 */
export function initials(name: string): string {
  const words = name.replace(/\([^)]*\)?/g, " ").split(/[\s.]+/).filter((word) => FIRST_LETTER.test(word));
  while (words.length > 0 && TITLES.has(words[0].toLowerCase())) words.shift();
  const malayalam = /[\u0D00-\u0D7F]/.test(words[0] ?? "");
  const ends = words.length > 1 && !malayalam ? [words[0], words[words.length - 1]] : words.slice(0, 1);
  return ends.map((word) => FIRST_LETTER.exec(word)![0].toUpperCase()).join("");
}
