# Architecture

## Folders

| Folder | Holds |
|---|---|
| `src/app` | Routes. `[lang]` is the public site (English at `/`, Malayalam at `/ml`), `admin` the staff console, `api` the server routes. A page reads its params, calls a loader and renders a view. |
| `src/components/sections`, `src/components/admin` | The views of the public pages and of the console |
| `src/components/{badges,cards,rows,people,navigation,…}` | Pieces that several views share |
| `src/components/ui` | shadcn/ui primitives and their variants |
| `src/lib` | API client and adapters (`lib/api`), loaders (`browse`, `changes`, `party`, `person`, `results`), URLs (`routes.ts`), i18n and formatting |
| `src/data` | Copy in both languages, keyed by API code, and the shapes of the place and search pages |
| `src/messages` | The message catalogue, read with `t()`: `en.json` and `ml.json`, where a page loads only its own language, and `shared.json` for texts a page needs in both |

## Which folder may import which

`app → sections, admin → shared components → ui → lib, data` (`hooks` and `stores` sit between components and `lib`)

Nothing imports upwards, and there are no import cycles. `components/ui` also takes no copy and no API code: its data comes in through props (importing a type is fine). ESLint enforces the layers (tests are exempt) and `npm run knip` finds the cycles; ESLint's own cycle rule made a lint run six times as slow.

`lib` and `data` still import each other's files: the adapters put copy into what they return. Splitting them into domain data and view mappers is open work in #14.

## Data

- Server Components call the API through `lib/api`; the browser never sees its address.
- Answers are cached for 60 seconds, across requests (`open-next.config.ts`, `lib/api/client.ts`). When the API is down, the last good answer is served for up to a day.
- Cloudflare keeps public pages for 60 seconds in front of the site, and an older copy for up to 5 more minutes while a new one is made (`cache` in `wrangler.jsonc`, rules in `lib/page-cache.ts`, #227). A page that did not load all its data is never kept. If the site fails, the last good copy is shown for up to a day. A page must not depend on the reader: no cookies, no request headers. A new deployment starts with an empty cache. Only the deployed site has this cache: look for `cf-cache-status` in the answer.
- `/sitemap.xml` is an index of five parts (`lib/sitemap-parts.ts`), `/sitemap-places.xml` and so on, served from a copy in Cloudflare KV (`SITEMAPS` in `wrangler.jsonc`, #231). An hourly trigger in `worker.mjs` rebuilds one part at a time; a failed rebuild keeps the old copy. Without KV (Docker, `next dev`) a part is built on each request.
- Page loaders are wrapped in React `cache`, so `generateMetadata` and the page share one run.
- A failed request, or an answer without the documented envelope or list, throws `ApiError`. The page then shows an error, never an empty list or a zero.
- Each record type is a zod schema in `lib/api/types.ts`, and its TypeScript type is read from it. A field that differs from its schema is logged once on the server ("API answer differs from …") and the page still renders: the live API sends nulls its docs do not mention.
- `lib/api/services.ts` is `server-only`: a browser file that imports it, also through a barrel such as `@/lib/person`, fails the build. Client code imports `@/lib/person/queries`.
- Links need a place's slug, which the API's place references do not have, so those pages still read the full place lists. The fields that would end this are asked for in gtech-mulearn/project-pap-backend#129.

## Rules for new code

Enforced by ESLint:

- No hex colours, palette colours or pixel sizes in class names. Use a token of `src/app/globals.css` or the spacing scale; add a token if one is missing. A new text or radius token also goes into the lists in `src/lib/utils.ts`, or `cn()` cannot merge it.
- Join class names with `cn()`, not template strings.
- Import types with `import type`.

Enforced by knip: no unused files, exports or packages, and no import cycles.

Checked in review:

- A new look is a new variant of a `ui` primitive, not a new set of classes.
- Every URL comes from `src/lib/routes.ts`, query strings included (`withQuery`).
- Page props use Next's generated `PageProps<"/route">`.
- A label looked up by an API code needs a fallback: the API can add codes.
- Every text exists in English and Malayalam.
- New logic comes with a unit test.
