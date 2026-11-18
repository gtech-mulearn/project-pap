import { cookies } from "next/headers";
import { LANG_COOKIE, toLang, type Lang } from "./i18n";

/** Reads the visitor's language (English by default) on the server. */
export async function getLang(): Promise<Lang> {
  const store = await cookies();
  return toLang(store.get(LANG_COOKIE)?.value);
}
