import en from "@/messages/en.json";
import ml from "@/messages/ml.json";
import type { Lang, MessageKey, MessageVars, Messages } from "./i18n.types";

export type { Lang, MessageKey, MessageVars, Messages } from "./i18n.types";

export const LANGS = ["en", "ml"] as const satisfies readonly Lang[];

// A Malayalam key missing from ml.json falls back to English (i18n README).
const catalogs: { en: Messages; ml: Partial<Messages> } = { en, ml };

export function isLang(value: string): value is Lang {
  return (LANGS as readonly string[]).includes(value);
}

export function otherLang(lang: Lang): Lang {
  return lang === "en" ? "ml" : "en";
}

/** The message for `key` in `lang`, with `{name}` placeholders filled from `vars`. */
export function t(lang: Lang, key: MessageKey, vars?: MessageVars): string {
  const message = catalogs[lang][key] ?? catalogs.en[key];
  if (!vars) return message;
  return message.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

/** English lives at the bare path, Malayalam under /ml. */
export function localePath(lang: Lang, path: string): string {
  if (lang === "en") return path;
  return path === "/" ? "/ml" : `/ml${path}`;
}

/** The language-free path of a URL path: "/ml/why" -> "/why", "/en" -> "/". */
export function basePath(pathname: string): string {
  const rest = pathname.replace(/^\/(en|ml)(?=\/|$)/, "");
  return rest === "" ? "/" : rest;
}
