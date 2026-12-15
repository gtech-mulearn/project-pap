import { FlipCard } from "@/components/cards";
import { cn } from "@/lib/utils";
import { ArtLayers } from "./ArtLayers";
import type { ArtFace, ArtLayersProps, GlanceArtProps } from "./art.types";
import { GLANCE_CARD_BOX, GLANCE_SCENES } from "./district-art.geometry";

const pct = (part: number, whole: number) => `${(part / whole) * 100}%`;

/**
 * Figma svg__gl_*: one glance illustration over the card face. The piece that turns over (sign, top sheet, tag) is
 * lifted out of the SVG into a FlipCard laid exactly over its place, so it can turn in real 3D.
 */
export function GlanceArt({
  kind,
  lang,
  values,
  flipped,
  classes,
  className,
}: GlanceArtProps) {
  const scene = GLANCE_SCENES[kind];
  const { group, box } = scene.flip;
  const [bx, by, bw, bh] = box;
  const layers = (keep: boolean): ArtLayersProps["scene"] => ({
    ...scene,
    groups: scene.groups.filter((g) => (g.name === group) === keep),
  });
  const piece = (face: ArtFace) => (
    <svg
      viewBox={`${bx} ${by} ${bw} ${bh}`}
      overflow="visible"
      className="size-full"
    >
      <ArtLayers
        scene={layers(true)}
        lang={lang}
        values={values}
        face={face}
        classes={classes}
      />
    </svg>
  );

  return (
    <span aria-hidden="true" className={cn("glance-art-frame", className)}>
      <span className="glance-art-box">
        <svg
          viewBox={`0 0 ${GLANCE_CARD_BOX.width} ${GLANCE_CARD_BOX.height}`}
          focusable="false"
          className="size-full overflow-visible"
        >
          <svg
            x={scene.x}
            y={scene.y}
            width={scene.width}
            height={scene.height}
            viewBox={`0 0 ${scene.width} ${scene.height}`}
            overflow="visible"
          >
            <ArtLayers
              scene={layers(false)}
              lang={lang}
              values={values}
              classes={classes}
            />
          </svg>
        </svg>
        <FlipCard
          front={piece("front")}
          back={piece("back")}
          flipped={flipped}
          className="absolute"
          style={{
            left: pct(scene.x + bx, GLANCE_CARD_BOX.width),
            top: pct(scene.y + by, GLANCE_CARD_BOX.height),
            width: pct(bw, GLANCE_CARD_BOX.width),
            height: pct(bh, GLANCE_CARD_BOX.height),
          }}
        />
      </span>
    </span>
  );
}
