"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { routes, searchHref } from "@/lib/routes";

type HomeSearchFormProps = {
  label: string;
  placeholder: string;
  locationLabel: string;
  locationHref: string;
};

/**
 * v3 01 Home search ("form Search"): white pill 64 px high (471 px desktop, full width phone), #E2D6B0 border,
 * 20 px search icon at 23 px, 17.5 px placeholder, then "Use my location" (48 px, #E3F1E7) and submit (48 px, ink),
 * 10 px apart, 8 px from the right edge. The EN placeholder sits 2 px above centre in Figma (pb 4).
 * Same behaviour as the v5 SearchField: submit opens 02 Search results, an empty submit does nothing, and without
 * JavaScript the form GETs /search?q=… (a blank query there redirects Home).
 */
export function HomeSearchForm({ label, placeholder, locationLabel, locationHref }: HomeSearchFormProps) {
  const router = useRouter();
  const id = useId();
  const [query, setQuery] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(searchHref(q));
  }

  return (
    <form
      role="search"
      action={routes.search}
      onSubmit={onSubmit}
      className="flex h-16 w-full items-center rounded-pill border border-[#e2d6b0] bg-surface pr-2 pl-[22px] has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-label desktop:w-[471px]"
    >
      <Image src="/assets/home-v3/search.svg" alt="" width={20} height={20} unoptimized className="shrink-0" />
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        name="q"
        type="search"
        autoComplete="off"
        value={query}
        placeholder={placeholder}
        onChange={(e) => setQuery(e.target.value)}
        className="ml-3 h-full min-w-px flex-1 bg-transparent pb-1 text-[17.5px] leading-normal text-ink lang-ml:pb-0 outline-none placeholder:text-[#757575] [&::-webkit-search-cancel-button]:hidden"
      />
      <Link
        href={locationHref}
        aria-label={locationLabel}
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#e3f1e7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
      >
        <Image src="/assets/home-v3/location.svg" alt="" width={20} height={20} unoptimized />
      </Link>
      <button
        type="submit"
        aria-label={label}
        className="ml-2.5 flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-inverse focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
      >
        <Image src="/assets/home-v3/go.svg" alt="" width={18} height={18} unoptimized />
      </button>
    </form>
  );
}
