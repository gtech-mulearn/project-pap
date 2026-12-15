import { NextResponse, type NextRequest } from "next/server";

/** English is served at the bare path: "/" and "/why" render the /en pages. Malayalam lives under /ml. */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (/^\/(en|ml)(\/|$)/.test(pathname)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? "/en" : `/en${pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip API routes, Next internals and files with an extension (art, favicon).
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
