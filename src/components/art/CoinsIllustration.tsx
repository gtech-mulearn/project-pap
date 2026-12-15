import { GlanceArt } from "./GlanceArt";
import type { CoinsIllustrationProps } from "./art.types";

/**
 * Figma svg__gl_gl-bag and svg__gl_gl-hand: the money bag and the hand with the coin pouch.
 * On click the card bounces, spills coins (CoinBurst) and the tag turns over; the rest keeps its Figma motion.
 */
export function CoinsIllustration({ kind, lang, values, flipped, className }: CoinsIllustrationProps) {
  return <GlanceArt kind={kind} lang={lang} values={values} flipped={flipped} className={className} />;
}
