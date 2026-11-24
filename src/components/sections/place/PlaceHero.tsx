import Image from "next/image";
import { Pill } from "@/components/ui/Pill";

type PlaceHeroProps = {
  eyebrow: string;
  title: string;
  summary: string;
  facts: string[];
  photo: { src: string; alt: string; credit: string };
};

/**
 * Figma "Slot · Place" (04): photo with a 55 % dark overlay, r 16, gap 12.
 * Desktop pt 150 / pb 36 / px 48, Display title; phone pt 96 / pb 20 / px 20, H2 title.
 */
export function PlaceHero({ eyebrow, title, summary, facts, photo }: PlaceHeroProps) {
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

      <p className="t-label w-full text-zari-500">{eyebrow}</p>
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
