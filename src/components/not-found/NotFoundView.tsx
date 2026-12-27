import Link from "next/link";
import { ArrowIcon } from "@/components/icons";
import { PILOT_DISTRICT } from "@/components/sections/places/trail";
import { Button } from "@/components/ui";
import { notFoundCopy as copy } from "@/data/not-found";
import { localePath, type Lang } from "@/lib/i18n";

const VIDEO = "/art/404/chenda-kombu.mp4";
// First frame, for readers who turn motion off (the video is hidden then).
const POSTER = "/art/404/chenda-kombu-poster.jpg";

/**
 * v6 404: a chenda drummer and a kombu player play over a giant "404". The video's white backdrop multiplies into the
 * cream page, so the numerals show through it and only the musicians sit in front. Renders the page's <main> and h1;
 * the caller renders the header and footer. `consoleApp`: the staff console's 404, whose only way on is /admin (its
 * hostname has no public pages).
 */
export function NotFoundView({ lang, consoleApp = false }: { lang: Lang; consoleApp?: boolean }) {
  return (
    // isolate + bg: the multiply blend needs the cream page inside its own stacking context, not a transparent one.
    <main
      id="main"
      tabIndex={-1}
      className="isolate flex flex-1 flex-col items-center overflow-hidden bg-background px-4 pt-8 pb-16 desk:pt-12 desk:pb-24"
    >
      <div className="relative flex w-full max-w-[640px] flex-col items-center">
        <p
          aria-hidden="true"
          className="pointer-events-none absolute top-[44%] left-1/2 -z-10 -translate-1/2 text-[clamp(150px,40vw,400px)] leading-none font-extrabold tracking-[-0.07em] whitespace-nowrap text-[color-mix(in_srgb,var(--kasavu-gold)_30%,var(--background))] select-none"
        >
          404
        </p>
        <video
          src={VIDEO}
          poster={POSTER}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
          className="aspect-[1024/716] w-full mix-blend-multiply motion-reduce:hidden"
        />
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed still in place of the video, no resizing needed */}
        <img
          src={POSTER}
          alt=""
          width={1024}
          height={716}
          className="hidden aspect-[1024/716] w-full mix-blend-multiply motion-reduce:block"
        />
        {/* The musicians' floor: the gold double rule of the loading screen. */}
        <span aria-hidden="true" className="-mt-3 h-2 w-4/5 border-y-[2.5px] border-(--kasavu-gold)" />
      </div>

      <div className="mt-8 flex max-w-[560px] flex-col items-center gap-3 text-center">
        <p className="text-caps-label font-bold text-emphasis uppercase">{copy.eyebrow[lang]}</p>
        <h1 className="text-[28px] leading-tight font-extrabold tracking-[-0.02em] text-balance desk:text-[40px]">
          {copy.title[lang]}
        </h1>
      </div>

      <nav aria-label={copy.suggestionsTitle[lang]} className="mt-8 flex w-full max-w-[560px] flex-col gap-3 desk:w-auto desk:max-w-none desk:flex-row">
        {consoleApp ? (
          <Button asChild>
            <Link href="/admin">
              {copy.console[lang]}
              <ArrowIcon className="size-4" />
            </Link>
          </Button>
        ) : (
          <>
            <Button asChild>
              <Link href={localePath(lang, "/")}>
                {copy.home[lang]}
                <ArrowIcon className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="shadow-hard-xs">
              <Link href={localePath(lang, `/district/${PILOT_DISTRICT}`)}>{copy.districts[lang]}</Link>
            </Button>
            <Button asChild variant="outline" className="shadow-hard-xs">
              <Link href={localePath(lang, `/place/${PILOT_DISTRICT}-lok-sabha`)}>{copy.representatives[lang]}</Link>
            </Button>
          </>
        )}
      </nav>
    </main>
  );
}
