import { NextResponse, type NextRequest } from "next/server";
import { LANG_COOKIE, type Lang } from "@/lib/i18n";

// v6 serves /mla/[slug] and /mp/[slug] with their tabs. The old /candidate/[slug] address and its v6 tabs still reach
// v6, which redirects them there; a person's other /candidate/ sub-pages are still v5.
export const V5_ROUTES = /^\/(about|browse|places|projects|search|source|wards)(\/|$)|^\/candidate\/[^/]+\/(?!(position|manifesto|projects|funds|sources|questions)\/?$)./;

/** The old (v5) pages read the language from the cookie, so every v6 page writes the language it shows. */
function withLang(response: NextResponse, lang: Lang) {
  response.cookies.set(LANG_COOKIE, lang, { path: "/", maxAge: 31536000, sameSite: "lax" });
  return response;
}

/** English is served at the bare path: "/" and "/why" render the /en pages. Malayalam lives under /ml. */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // The old (v5) pages in src/app/(v5) have no [lang] segment: serve them as they are.
  if (V5_ROUTES.test(pathname)) return NextResponse.next();
  const prefix = pathname.match(/^\/(en|ml)(?=\/|$)/)?.[1] as Lang | undefined;
  if (prefix) return withLang(NextResponse.next(), prefix);

  // Old pages link "Home" to "/": keep a Malayalam reader in Malayalam.
  // shortcut: relies on the Referer header; a browser that strips it lands on English.
  const from = request.headers.get("referer");
  const fromV5 = from !== null && URL.canParse(from) && V5_ROUTES.test(new URL(from).pathname);
  if (fromV5 && request.cookies.get(LANG_COOKIE)?.value === "ml") {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? "/ml" : `/ml${pathname}`;
    return NextResponse.redirect(url);
  }

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? "/en" : `/en${pathname}`;
  return withLang(NextResponse.rewrite(url), "en");
}

export const config = {
  // Skip API routes, Next internals and files with an extension (art, favicon).
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
