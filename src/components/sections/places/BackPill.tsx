"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";

/** Figma "‹ Back": goes back a page, or to `fallback` when the page was opened directly. */
export function BackPill({ label, fallback }: { label: string; fallback: string }) {
  const router = useRouter();

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push(fallback);
  }

  return (
    <Button variant="outline" onClick={goBack} className="h-8.5 shrink-0 rounded-full px-3 text-chip">
      {label}
    </Button>
  );
}
