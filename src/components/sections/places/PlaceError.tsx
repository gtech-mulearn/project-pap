import { liveCopy } from "@/data/live-copy";
import { ApiError } from "@/lib/api/client";
import type { Lang } from "@/lib/i18n";

/**
 * The v6 place pages' answer when the PAP API fails: the same copy and error code as ApiErrorState (v5), inside the
 * v6 layout's header and footer. Never sample data. "Try again" is a plain link, so the server is asked again.
 * data-load-error keeps public/sw.js from saving this page for offline reading.
 */
export function PlaceError({ lang, error, retryHref }: { lang: Lang; error: unknown; retryHref: string }) {
  const api = error instanceof ApiError ? error : null;
  const code = api ? (api.status ? `${api.code} (${api.status})` : api.code) : "server_error";

  // Padding on main, width on the inner box: `box-content w-full px-5` made the page 40 px wider than the screen (#110).
  return (
    <main id="main" tabIndex={-1} data-load-error className="flex-1 px-5 pt-10 pb-12 desk:px-4">
      <div className="mx-auto max-w-page">
        <div role="alert">
          <p className="text-chip text-emphasis uppercase">{liveCopy.error.eyebrow[lang]}</p>
          <h1 className="mt-1 text-section-title">{liveCopy.error.title[lang]}</h1>
          <p className="mt-2 max-w-[64ch] text-body text-copy">{liveCopy.error.description[lang]}</p>
          <p className="mt-2 text-row-meta text-muted-foreground">
            {liveCopy.error.details[lang]}: {code}
          </p>
        </div>
        <a href={retryHref} className="mt-5 inline-flex h-11 items-center rounded-full border-2 border-border bg-card px-5 text-button hover:bg-accent">
          {liveCopy.error.retry[lang]}
        </a>
      </div>
    </main>
  );
}
