/**
 * What a page may load. Report-only for now: the browser logs what the policy would block and blocks nothing.
 * Next and the loading screen use inline scripts and styles; photos come from the API's media server.
 */
const contentPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** Sent on every page and /api/* answer (#109). Files Cloudflare serves itself get theirs from public/_headers. */
export const SECURITY_HEADERS = [
  { key: "Content-Security-Policy-Report-Only", value: contentPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];
