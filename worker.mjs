// The Cloudflare Worker (`main` in wrangler.jsonc): the site as OpenNext builds it, behind the rules of src/lib/page-cache.ts.
import { AsyncLocalStorage } from "node:async_hooks";
import site from "./.open-next/worker.js";
import { servePage } from "./src/lib/page-cache";

const loads = new AsyncLocalStorage();

const worker = {
  fetch: (request, env, ctx) => servePage(request, loads, (pageRequest) => site.fetch(pageRequest, env, ctx)),
};

export default worker;
