"use client";

import { useRouter } from "next/navigation";
import { routes } from "@/lib/routes";
import { ChevIcon } from "@/components/ui/ChevIcon";

type BackButtonProps =
  | { variant: "text"; label: string }
  | { variant: "circle"; label: string };

/**
 * Back navigation. "text" is the desktop breadcrumb "‹ Back"; "circle" is the
 * phone header "go:back" (40 px track-coloured circle). Falls back to Home when
 * the page was opened directly (no history entry to return to).
 */
export function BackButton({ variant, label }: BackButtonProps) {
  const router = useRouter();

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push(routes.home);
  }

  if (variant === "circle") {
    return (
      <button
        type="button"
        onClick={goBack}
        aria-label={label}
        className="flex size-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-pill bg-track focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
      >
        <ChevIcon direction="left" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={goBack}
      className="t-strong shrink-0 cursor-pointer text-left text-label focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
    >
      {label}
    </button>
  );
}
