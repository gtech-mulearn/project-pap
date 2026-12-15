import { GlanceArt } from "./GlanceArt";
import type { GlanceIllustrationProps } from "./art.types";

const ARM_SWING = "animate-art-arm-swing swing-strong";

/** Card 1 hover: only the man's raised arm (left of the screen) swings. */
const HOVER = { manArmRaised: "group-hover:animate-art-arm-swing-hover" };

/** Card 1 click: both figures bounce, all four arms swing, the sign holds still while it turns. */
const CLICK = {
  woman: "animate-art-body-bounce",
  man: "animate-art-body-bounce",
  womanArmRaised: ARM_SWING,
  womanArmLow: ARM_SWING,
  manArmRaised: ARM_SWING,
  manArmLow: ARM_SWING,
  sign: "animate-none",
};

/** Figma svg__gl_gl-people: the woman and the man holding up the number of representatives. */
export function CoupleIllustration({ lang, values, flipped, playing, className }: GlanceIllustrationProps) {
  return (
    <GlanceArt kind="people" lang={lang} values={values} flipped={flipped} classes={playing ? CLICK : HOVER} className={className} />
  );
}
