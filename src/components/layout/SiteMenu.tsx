"use client";

import { MenuIcon, SearchIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import { Button, Input, Popover, PopoverContent, PopoverTrigger } from "@/components/ui";
import { basePath, localePath, t, type Lang, type MessageKey } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const ITEMS: { path: string; label: MessageKey }[] = [
  { path: routes.home, label: "nav.home" },
  { path: routes.browse(), label: "nav.browse" },
  { path: routes.results(), label: "nav.results" },
  { path: routes.changes(), label: "changes.title" },
  { path: "/about", label: "footer.about" },
];

function MenuLinks({ lang, className, onFollow }: { lang: Lang; className: string; onFollow?: () => void }) {
  const here = basePath(usePathname() ?? "/");
  return (
    <nav aria-label={t(lang, "nav.menu")}>
      <ul className={className}>
        {ITEMS.map(({ path, label }) => {
          // One seat's result (/results/…) is still under Results.
          const current = here === path || (path !== routes.home && here.startsWith(`${path}/`));
          // Tighter from 900 to 1023px: the Malayalam site name needs the room.
          return (
            <li key={path}>
              <Link
                href={localePath(lang, path)}
                prefetch={false}
                aria-current={current ? "page" : undefined}
                onClick={onFollow}
                className={cn("flex min-h-11 items-center rounded-full px-3 text-chip desk:max-lg:px-2", current ? "bg-foreground text-background" : "hover:bg-accent")}
              >
                {t(lang, label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** A plain form: the header is outside the data client that SearchBox needs. */
function MenuSearch({ lang }: { lang: Lang }) {
  const id = useId();
  return (
    <form role="search" action={localePath(lang, routes.search)} className="flex flex-col gap-2">
      <label htmlFor={id} className="text-chip">
        {t(lang, "search.label")}
      </label>
      <div className="flex gap-2">
        <Input id={id} type="search" name="q" required autoComplete="off" />
        <Button type="submit" className="px-4">
          {t(lang, "search.submit")}
        </Button>
      </div>
    </form>
  );
}

/** The header's menu and search (#229): in a row on a desktop, behind one button on a phone. */
export function SiteMenu({ lang }: { lang: Lang }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="flex items-center gap-1 max-desk:hidden">
        <MenuLinks lang={lang} className="flex items-center" />
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={t(lang, "search.submit")}>
              <SearchIcon aria-hidden className="size-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" aria-label={t(lang, "search.submit")} className="w-90">
            <MenuSearch lang={lang} />
          </PopoverContent>
        </Popover>
      </div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="icon" aria-label={t(lang, "nav.menu")} className="size-11 shrink-0 desk:hidden">
            <MenuIcon aria-hidden className="size-5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" aria-label={t(lang, "nav.menu")} className="flex w-80 flex-col gap-4 desk:hidden">
          <MenuLinks lang={lang} className="flex flex-col" onFollow={() => setOpen(false)} />
          <MenuSearch lang={lang} />
        </PopoverContent>
      </Popover>
    </>
  );
}
