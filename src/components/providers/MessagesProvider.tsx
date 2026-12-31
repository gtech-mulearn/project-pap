"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import type { Lang } from "@/lib/i18n";

// After a failed download the page stays as the server sent it, to read: without its texts it would be drawn wrong.
const stay = () => new Promise<never>(() => {});
const English = dynamic(() => import("./EnglishMessages").catch(stay));
const Malayalam = dynamic(() => import("./MalayalamMessages").catch(stay));

/** Loads the texts of the page's language in the browser before anything inside it is drawn there (#239). */
export function MessagesProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const Messages = lang === "ml" ? Malayalam : English;
  return <Messages>{children}</Messages>;
}
