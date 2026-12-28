"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  CoinsIllustration,
  CoupleIllustration,
  FilesIllustration,
} from "@/components/art";
import { CoinBurst } from "@/components/effects";
import { Card, Toggle } from "@/components/ui";
import type { GlanceKind } from "@/components/art";
import type { GlanceValues } from "@/lib/district";
import { t, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { GLANCE_PLAY_MS } from "./glance-card.config";
import {
  GLANCE_EFFECTS,
  GLANCE_TILT,
  tapGlanceCard,
} from "./glance-card.logic";
import type { GlanceCardProps } from "./district.types";

const ART = "pointer-events-none absolute inset-0 size-full";

const TILT = {
  left: "hover:-rotate-2 focus-visible:-rotate-2",
  right: "hover:rotate-2 focus-visible:rotate-2",
};

function cardLabel(kind: GlanceKind, lang: Lang, values: GlanceValues): string {
  if (kind === "people")
    return t(lang, "glance.reps.label", { mp: values.mp, mla: values.mla });
  if (kind === "papers")
    return t(lang, "glance.works.label", { seats: values.seats });
  if (kind === "bag") return t(lang, "glance.funds.label");
  return t(lang, "glance.plan.label");
}

/** Why a card's figure is the dash: "Not added yet" (the panel's footnote explains the dash) or "Could not load". */
function cardNote(kind: GlanceKind, values: GlanceValues): string {
  return kind === "papers" ? values.worksNote : kind === "bag" ? values.fundsNote : kind === "hand" ? values.planNote : "";
}

/**
 * Figma button.gl: an illustrated figure. Each tap turns its sign or tag over in 3D (04 → 04b and back) and replays
 * the card's effects. A shadcn Toggle (real button, aria-pressed, Enter and Space) around a shadcn Card.
 */
export function GlanceCard({ lang, kind, values }: GlanceCardProps) {
  const [flipped, setFlipped] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [burst, setBurst] = useState(0);
  const card = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function tap() {
    const next = tapGlanceCard(kind, flipped);
    if (playing) {
      // Restart the CSS animations: take their classes off, let the browser see that, then put them back.
      flushSync(() => setPlaying(false));
      void card.current?.offsetWidth;
    }
    setFlipped(next.flipped);
    setPlaying(true);
    if (next.effects.coins) setBurst((count) => count + 1);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPlaying(false), GLANCE_PLAY_MS);
  }

  const effects = GLANCE_EFFECTS[kind];
  const label = cardLabel(kind, lang, values);
  const note = cardNote(kind, values);
  const art =
    kind === "people" ? (
      <CoupleIllustration
        lang={lang}
        values={values}
        flipped={flipped}
        playing={playing}
        className={ART}
      />
    ) : kind === "papers" ? (
      <FilesIllustration
        lang={lang}
        values={values}
        flipped={flipped}
        playing={playing}
        className={ART}
      />
    ) : (
      <CoinsIllustration
        kind={kind}
        lang={lang}
        values={values}
        flipped={flipped}
        playing={playing}
        className={ART}
      />
    );

  return (
    <Toggle
      variant="glance"
      size="tile"
      pressed={flipped}
      onPressedChange={tap}
      className={TILT[GLANCE_TILT[kind]]}
    >
      <Card
        asChild
        tone={flipped ? "tileBack" : "tile"}
        className={cn(
          "relative size-full transition duration-hover group-hover:shadow-card-hover group-focus-visible:shadow-card-hover",
          playing && effects.cardBounce && "animate-card-bounce",
        )}
      >
        <span ref={card} data-slot="glance-card">
          {art}
          {/* A failed figure says so in place of the label; "Not added yet" is read out only, the label keeps its fit. */}
          <span className="relative text-glance-label wrap-anywhere text-copy">
            {note === t(lang, "glance.error") ? (
              <>
                <span className="sr-only">{label}: </span>
                {note}
              </>
            ) : (
              <>
                {label}
                {note && <span className="sr-only"> · {note}</span>}
              </>
            )}
          </span>
          {effects.coins && <CoinBurst burst={burst} />}
        </span>
      </Card>
    </Toggle>
  );
}
