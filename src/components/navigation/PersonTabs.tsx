import Link from "next/link";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { PersonTabsProps } from "./navigation.types";

/**
 * Figma V6/Tab (564:8266) row on a person page. Each tab is its own page, so this is a nav of links with
 * aria-current, not an in-page tablist. Scrolls sideways on a phone.
 */
export function PersonTabs({ lang, office, slug, active, counts = {}, omit = [], className }: PersonTabsProps) {
  const tabs = [
    { id: "overview", label: t(lang, "mla.overview"), path: "" },
    { id: "position", label: t(lang, "mla.political_position"), path: "/position" },
    { id: "manifesto", label: t(lang, "person.tab_manifesto"), path: "/manifesto" },
    { id: "projects", label: t(lang, "person.tab_projects"), path: "/projects" },
    { id: "funds", label: t(lang, "person.tab_funds"), path: "/funds" },
    { id: "sources", label: t(lang, "person.tab_sources"), path: "/sources" },
    { id: "questions", label: t(lang, "mla.niyamasabha_phase_2"), path: "/questions" },
  ] as const;

  return (
    <nav aria-label={t(lang, "person.tabs_label")} className={cn("-mx-5 overflow-x-auto px-5 desk:mx-0 desk:px-0", className)}>
      <ul className="flex min-w-max gap-1 border-b border-line">
        {tabs.filter((tab) => !omit.includes(tab.id)).map((tab) => {
          const current = tab.id === active;
          const count = counts[tab.id];
          return (
            <li key={tab.id}>
              <Link
                href={localePath(lang, routes.office(office, slug, tab.path))}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "relative flex h-11 items-center px-3 text-button whitespace-nowrap",
                  current
                    ? "text-foreground after:absolute after:inset-x-0 after:-bottom-px after:h-1 after:bg-icon-accent"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {count === undefined ? tab.label : `${tab.label} ${count}`}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
