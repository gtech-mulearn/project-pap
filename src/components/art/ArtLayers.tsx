import { GLANCE_MISSING } from "@/lib/district";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ArtLayersProps, ArtMotion, ArtText, ArtTextTone } from "./art.types";

const MOTION: Record<ArtMotion, string> = {
  birds: "animate-art-birds",
  waveLeft: "animate-art-wave-left",
  waveRight: "animate-art-wave-right",
  net: "animate-art-net",
  bobSign: "animate-art-bob-sign",
  bobCoins: "animate-art-bob-coins",
  bobPalm: "animate-art-bob-palm",
  sway: "animate-art-sway",
  swing: "animate-art-swing",
  swingSlow: "animate-art-swing-slow",
  sparkle: "animate-art-sparkle",
  spin: "animate-art-spin",
  drift: "animate-art-drift",
  crown: "animate-art-crown",
  rock: "animate-art-rock",
};

const TONE: Record<ArtTextTone, string> = {
  ink: "fill-foreground",
  emphasis: "fill-emphasis",
  note: "fill-art-note",
  bag: "fill-art-bag",
  coin: "fill-art-coin",
};

const pivot = (origin?: readonly number[]) =>
  origin ? { transformOrigin: `${origin[0]}px ${origin[1]}px` } : undefined;

/**
 * Draws a district art scene (Figma layers, in Figma order) inside an <svg>.
 * Custom: an illustration, which no shadcn primitive covers. Each group and named part moves around its own pivot.
 */
export function ArtLayers({ scene, lang = "en", values, face, classes }: ArtLayersProps) {
  function label(text: ArtText) {
    const vars = Object.fromEntries(
      Object.entries(text.vars ?? {}).map(([name, field]) => [name, field && values ? values[field] : ""]),
    );
    return t(lang, text.key, vars);
  }

  return scene.groups.map((group, g) => (
    <g
      key={g}
      className={cn(
        group.origin && "transform-view",
        group.motion && MOTION[group.motion],
        group.name && classes?.[group.name],
      )}
      style={pivot(group.origin)}
    >
      {group.parts.map((part, p) =>
        face && part.face && part.face !== face ? null : (
          <g
            key={p}
            className={cn(part.origin && "transform-view", part.name && classes?.[part.name])}
            style={pivot(part.origin)}
          >
            {part.src && (
              <image
                href={part.src}
                x={part.box?.[0]}
                y={part.box?.[1]}
                width={part.box?.[2] ?? scene.width}
                height={part.box?.[3] ?? scene.height}
              />
            )}
            {part.texts
              ?.filter((text) => !(text.optional && values?.[text.optional] === GLANCE_MISSING))
              .map((text, i) => (
              <text
                key={i}
                transform={`matrix(${text.matrix.join(" ")})`}
                x={text.center ? text.width / 2 : 0}
                y={text.height / 2}
                fontSize={text.size}
                textAnchor={text.center ? "middle" : "start"}
                dominantBaseline="central"
                className={cn("font-bold", TONE[text.tone])}
              >
                {label(text)}
              </text>
            ))}
          </g>
        ),
      )}
    </g>
  ));
}
