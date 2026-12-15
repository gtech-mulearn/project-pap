import { NextResponse, type NextRequest } from "next/server";

const V5_ROUTES = /^\/(about|browse|candidate|places|projects|search|source|wards|v5-home)(\/|$)/;

/** English is served at the bare path: "/" and "/why" render the /en pages. Malayalam lives under /ml. */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (/^\/(en|ml)(\/|$)/.test(pathname)) return NextResponse.next();
  // The old (v5) pages in src/app/(v5) have no [lang] segment: serve them as they are.
  if (V5_ROUTES.test(pathname)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? "/en" : `/en${pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip API routes, Next internals and files with an extension (art, favicon).
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
