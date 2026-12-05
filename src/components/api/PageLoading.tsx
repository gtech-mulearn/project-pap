import { getLang } from "@/lib/get-lang";
import { liveCopy } from "@/data/live-copy";
import { SiteHeader } from "@/components/layout/SiteHeader";

/**
 * Loading state of pages that read the PAP API (used by their loading.tsx): the real header, then the page's
 * Main layout with placeholder blocks in the track colour, so nothing jumps when the data arrives.
 * Pulses only when motion is allowed.
 */
export async function PageLoading({ blocks = 3 }: { blocks?: number }) {
  const lang = await getLang();
  const bar = "rounded-sm bg-track motion-safe:animate-pulse";
  return (
    <>
      <SiteHeader lang={lang} variant="page" />
      <main
        aria-busy="true"
        className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16"
      >
        <p role="status" className="sr-only">
          {liveCopy.loading[lang]}
        </p>
        <div aria-hidden className="flex w-full flex-col gap-3 rounded-md border border-cream-500 bg-surface p-4 desktop:px-8 desktop:py-7">
          <div className={`h-4 w-40 ${bar}`} />
          <div className={`h-10 w-2/3 max-w-[480px] ${bar}`} />
          <div className={`h-5 w-full max-w-[640px] ${bar}`} />
        </div>
        {Array.from({ length: blocks }, (_, i) => (
          <div key={i} aria-hidden className="flex w-full flex-col gap-3 rounded-md border border-cream-500 bg-surface p-4 shadow-rest desktop:p-6">
            <div className={`h-6 w-56 ${bar}`} />
            <div className="grid w-full grid-cols-1 gap-3 desktop:grid-cols-2">
              <div className={`h-[72px] ${bar}`} />
              <div className={`h-[72px] ${bar}`} />
            </div>
          </div>
        ))}
      </main>
    </>
  );
}
