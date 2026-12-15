import type { Lang } from "@/lib/i18n";
import { ApiError } from "@/lib/api/client";
import { liveCopy } from "@/data/live-copy";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Block } from "@/components/ui/Block";
import { Fact } from "@/components/ui/Fact";

/**
 * Shown when the PAP API fails (unreachable, timeout, or an error answer). The page says so plainly, with the API's
 * own error code and message, instead of hiding the failure or falling back to sample data.
 * Same Main container, type styles and Block as the v5 pages. Server-rendered: "Try again" reloads the page.
 */
export function ApiErrorState({ lang, error, retryHref }: { lang: Lang; error: unknown; retryHref: string }) {
  const api = error instanceof ApiError ? error : null;
  const code = api ? (api.status ? `${api.code} (${api.status})` : api.code) : "server_error";
  // ApiError messages are the API's own (docs: never internals) or ours; other errors are not shown.
  const message = api?.message ?? "Unexpected error while reading the data service.";

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={liveCopy.error.title[lang]} />
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        <div role="alert" className="flex w-full flex-col items-start gap-2">
          <p className="t-label w-full text-label">{liveCopy.error.eyebrow[lang]}</p>
          <h1 className="t-h2 w-full text-ink">{liveCopy.error.title[lang]}</h1>
          <p className="t-body w-full max-w-[64ch] text-body">{liveCopy.error.description[lang]}</p>
        </div>

        <Block title={liveCopy.error.details[lang]}>
          <div className="flex w-full flex-wrap content-start items-start gap-x-4 gap-y-3 desktop:gap-x-6">
            <Fact label="Error" value={code} />
            {api?.path && <Fact label="Endpoint" value={`/api/v1${api.path}`} />}
          </div>
          <p className="t-caption w-full text-muted-foreground [overflow-wrap:anywhere]">{message}</p>
        </Block>

        {/* A plain link: a full reload asks the server again */}
        <a
          href={retryHref}
          className="t-strong flex h-[46px] items-center justify-center rounded-pill bg-inverse px-5 whitespace-nowrap text-on-inverse focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
        >
          {liveCopy.error.retry[lang]}
        </a>
      </main>
    </>
  );
}
