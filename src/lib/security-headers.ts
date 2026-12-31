/** Where the API's photos are. PAP_MEDIA_URL replaces it, set when the site is built (.env.example). */
const DEFAULT_MEDIA_URL = "https://pap-media.devwithpranav.in";

/**
 * What a page may load; the browser blocks anything else (#194).
 * Next and the loading screen use inline scripts and styles; photos come from the API's media server.
 */
const contentPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' ${new URL(process.env.PAP_MEDIA_URL || DEFAULT_MEDIA_URL).origin}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** Sent on every page and /api/* answer (#109). Files Cloudflare serves itself get theirs from public/_headers. */
export const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: contentPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  // One day, this host only: browsers cannot be told to forget it early. Raise it, here and in public/_headers, once https works well on the real domain (#198).
  { key: "Strict-Transport-Security", value: "max-age=86400" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The location only for "use my location" on Home: the browser still asks the reader first.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
];
