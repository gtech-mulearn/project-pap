"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LANG_COOKIE, type Lang } from "@/lib/i18n";

/** Switches the site language on the same route: stores a cookie and re-renders server content. */
export function useLanguage() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function setLanguage(lang: Lang) {
    document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = lang;
    startTransition(() => router.refresh());
  }

  return { setLanguage, pending };
}
