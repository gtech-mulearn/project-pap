import Image from "next/image";
import { Pill } from "@/components/ui/Pill";

type PlaceHeroProps = {
  eyebrow: string;
  title: string;
  summary: string;
  /** Fact pills ("2 municipalities"); 04 only. */
  facts?: string[];
  /** Photo version (04). Without a photo the slot is the plain white header card (05). */
  photo?: { src: string; alt: string; credit: string };
};

/**
 * Figma "Slot · Place".
 * With photo (04): 55 % dark overlay, r 16, gap 12. Desktop pt 150 / pb 36 / px 48, Display title;
 * phone pt 96 / pb 20 / px 20, H2 title.
 * Plain (05): white card, cream border, r 16, no shadow, gap 12. Desktop py 28 / px 32, phone p 16;
 * eyebrow in the label colour, ink title (Display / H2), body text.
 */
export function PlaceHero({ eyebrow, title, summary, facts = [], photo }: PlaceHeroProps) {
  if (!photo) {
    return (
      <section className="flex w-full flex-col items-start gap-3 overflow-hidden rounded-md border border-border bg-surface p-4 desktop:px-8 desktop:py-7">
        <p className="t-label w-full text-label">{eyebrow}</p>
        <h1 className="t-h2 desktop:t-display w-full text-ink">{title}</h1>
        <p className="t-body w-full text-body">{summary}</p>
      </section>
    );
  }

  return (
    <section className="relative isolate flex w-full flex-col items-start gap-3 overflow-hidden rounded-md px-5 pt-24 pb-5 desktop:px-12 desktop:pt-[150px] desktop:pb-9">
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        priority
        sizes="(min-width: 1440px) 1120px, (min-width: 1024px) calc(100vw - 320px), calc(100vw - 32px)"
        className="pointer-events-none -z-10 object-cover"
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-hero-overlay" />

      <p className="t-label w-full text-hero-eyebrow">{eyebrow}</p>
      <h1 className="t-h2 desktop:t-display w-full text-on-inverse">{title}</h1>
      <p className="t-body w-full text-on-inverse">{summary}</p>
      <div className="flex w-full flex-wrap content-start items-start gap-2">
        {facts.map((f) => (
          <Pill key={f}>{f}</Pill>
        ))}
      </div>
      <p className="t-caption w-full text-on-inverse opacity-80">{photo.credit}</p>
    </section>
  );
}
