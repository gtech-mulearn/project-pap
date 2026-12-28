import { cookies, headers } from "next/headers";
import { LANG_COOKIE, LANG_HEADER, toLang, type Lang } from "./i18n";

/**
 * Reads the visitor's language on the server: the address's language (the middleware's header), else the language
 * cookie, else English. The 404 pages have no [lang] param, so this is how /ml/… shows the Malayalam 404.
 */
export async function getLang(): Promise<Lang> {
  const [store, sent] = await Promise.all([cookies(), headers()]);
  return toLang(sent.get(LANG_HEADER) ?? store.get(LANG_COOKIE)?.value);
}
