import { GlanceArt } from "./GlanceArt";
import type { GlanceIllustrationProps } from "./art.types";

/** Card 2 click: each file wobbles, one stagger step after the one below it; the top sheet turns over instead. */
const CLICK = {
  file1: "animate-art-wobble",
  file2: "animate-art-wobble stagger-1",
  file3: "animate-art-wobble stagger-2",
  file4: "animate-art-wobble stagger-3",
  file5: "animate-art-wobble stagger-4",
  file6: "animate-art-wobble stagger-5",
  file7: "animate-art-wobble stagger-6",
  file8: "animate-art-wobble stagger-7",
};

/** Figma svg__gl_gl-papers: the pile of works files with "184" on the top sheet. */
export function FilesIllustration({ lang, values, flipped, playing, className }: GlanceIllustrationProps) {
  return (
    <GlanceArt
      kind="papers"
      lang={lang}
      values={values}
      flipped={flipped}
      classes={playing ? CLICK : undefined}
      className={className}
    />
  );
}
