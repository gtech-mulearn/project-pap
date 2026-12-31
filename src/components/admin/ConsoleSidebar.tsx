"use client";

import {
  BadgeCheckIcon,
  ChevronRightIcon,
  ClipboardListIcon,
  FileCheckIcon,
  FlagIcon,
  FolderIcon,
  HardHatIcon,
  IndianRupeeIcon,
  LandmarkIcon,
  LayoutDashboardIcon,
  LibraryBigIcon,
  MapIcon,
  MapPinIcon,
  MergeIcon,
  MessageSquareTextIcon,
  ScrollTextIcon,
  SheetIcon,
  SlidersHorizontalIcon,
  UserCogIcon,
  UsersIcon,
  VoteIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Tooltip } from "radix-ui";
import { useEffect, useRef, useSyncExternalStore, type ReactElement } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { consoleRoutes } from "@/lib/routes";
import { canAdmin, canVerify, type Me } from "@/lib/staff/client";
import { cn } from "@/lib/utils";
import { categorise, inMenu, kindHref, splitLabel } from "./catalogue";
import { groupOpen, setGroup, toggleMenu, useMenuState } from "./menuState";
import { ErrorNote, useKinds } from "./parts";
import { MenuSkeleton } from "./Skeleton";

/** One icon per group of catalogue.ts; a group without one gets the folder. */
const GROUP_ICONS: Record<string, LucideIcon> = {
  people: UsersIcon,
  elections: VoteIcon,
  parties: FlagIcon,
  places: MapPinIcon,
  promises: ScrollTextIcon,
  works: HardHatIcon,
  funds: IndianRupeeIcon,
  declarations: FileCheckIcon,
  councils: LandmarkIcon,
  sources: LibraryBigIcon,
};

const rowClass = "relative flex min-h-control w-full items-center gap-2.5 rounded-sm px-2.5 py-1 text-left text-note transition-colors hover:bg-accent md:min-h-8";

const iconClass = "relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-colors hover:bg-accent data-[state=open]:bg-accent";

/** The page you are on: a quiet fill and the gold edge. */
const currentClass = "bg-secondary font-bold before:absolute before:inset-y-1 before:left-0 before:w-0.75 before:rounded-full before:bg-icon-accent hover:bg-secondary";

/** Whether the screen is wide enough for the menu beside the page (Tailwind's md); the drawer always shows words. */
const WIDE = "(min-width: 48rem)";
const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const useWide = () => useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => true);

/**
 * The side menu. On a wide screen it shrinks to a strip of icons (the top bar's button, or Ctrl+B) and stays as it was left; on a
 * phone it is a drawer over the page (`drawerOpen`), closed by choosing a page, tapping outside it or Escape.
 */
export function ConsoleSidebar({ me, drawerOpen, onClose }: { me: Me; drawerOpen: boolean; onClose: () => void }) {
  const collapsed = useMenuState().collapsed;
  const rail = useWide() && collapsed;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && drawerOpen) onClose();
      if (e.key.toLowerCase() === "b" && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && !e.repeat) {
        e.preventDefault();
        toggleMenu();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, onClose]);

  return (
    <>
      {drawerOpen && <div aria-hidden className="absolute inset-0 z-10 bg-foreground/40 md:hidden" onClick={onClose} />}
      <aside
        id="console-nav"
        className={cn(
          "absolute inset-y-0 left-0 z-10 w-72 max-w-[85%] shrink-0 overflow-x-hidden overflow-y-auto border-r border-border bg-card",
          "md:visible md:static md:w-60 md:max-w-none md:transition-[width] md:duration-200 motion-reduce:transition-none",
          // `invisible`: a closed drawer's links must not take the Tab key.
          !drawerOpen && "invisible",
          // No scrollbar in the strip: it would push the icons off centre.
          collapsed && "md:w-14 md:[scrollbar-width:none]",
        )}
      >
        <Tooltip.Provider delayDuration={200} disableHoverableContent>
          <ConsoleNav me={me} rail={rail} onNavigate={onClose} />
        </Tooltip.Provider>
      </aside>
    </>
  );
}

/** The name of an icon in the strip, beside it on hover or keyboard focus. */
function IconName({ name, children }: { name: string; children: ReactElement }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content side="right" sideOffset={12} className="z-50 rounded-sm bg-primary px-2.5 py-1 text-row-meta font-bold text-primary-foreground">
          {name}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

/**
 * Dashboard and work queues by role, then the kinds that have their own page, in groups that fold (GET /kinds; admin
 * notes summary). Kinds added inside another record are left out (catalogue.ts). The data sheet upload is retired
 * (N44, Q10): data comes in through each section's Import and, for admins, the live data import. As a strip (`rail`), a group opens its pages beside it.
 */
function ConsoleNav({ me, rail, onNavigate }: { me: Me; rail: boolean; onNavigate: () => void }) {
  const pathname = usePathname();
  /** The kind being worked on, from the address. */
  const kind = useSearchParams().get("kind");
  const kinds = useKinds();
  const menu = useMenuState();
  const nav = useRef<HTMLElement>(null);

  // Opened from elsewhere (the search, a link on a page): bring the current page's link into view.
  useEffect(() => {
    nav.current?.querySelector("[aria-current=page]")?.scrollIntoView({ block: "nearest" });
  }, [kinds.data, rail, pathname, kind]);

  const page = (href: string, label: string, Icon: LucideIcon, current = pathname === href) =>
    rail ? (
      <IconName name={label}>
        <Link href={href} aria-label={label} aria-current={current ? "page" : undefined} className={cn(iconClass, current && currentClass)}>
          <Icon aria-hidden className="size-4" />
        </Link>
      </IconName>
    ) : (
      <Link href={href} onClick={onNavigate} aria-current={current ? "page" : undefined} className={cn(rowClass, current && currentClass)}>
        <Icon aria-hidden className="size-4 shrink-0" />
        {label}
      </Link>
    );
  const isCurrent = (code: string) => (code === "person" ? pathname.startsWith("/admin/people") : code === kind && pathname !== "/admin/queue");

  return (
    // A fixed width, so the words do not re-wrap while the menu slides shut.
    <nav ref={nav} aria-label="Console" className={cn("flex flex-col gap-0.5 p-2.5 md:w-59.75", rail && "items-center px-0 md:w-13.75")}>
      {page("/admin", "Dashboard", LayoutDashboardIcon, pathname === "/admin" && !kind)}
      {canVerify(me) && page("/admin/queue", "To verify", BadgeCheckIcon)}
      {page("/admin/reports", "Reader feedback", MessageSquareTextIcon)}
      {page("/admin/coverage", "Coverage register", ClipboardListIcon)}
      {page("/admin/merges", "Merge people", MergeIcon)}
      {page(consoleRoutes.mapShapes, "Map shapes", MapIcon)}
      {page(consoleRoutes.mapSettings, "Map settings", SlidersHorizontalIcon)}
      {canAdmin(me) && page(consoleRoutes.liveImport, "Live data import", SheetIcon)}
      {canAdmin(me) && page("/admin/accounts", "Staff accounts", UserCogIcon)}
      {rail ? (
        <hr className="my-2 w-7 border-t border-border" />
      ) : (
        <p className="mt-2.5 border-t border-border px-2.5 pt-3 pb-1 text-row-meta font-bold text-muted-foreground">Records</p>
      )}
      {kinds.isPending && !rail && <MenuSkeleton />}
      {kinds.error && !rail && <ErrorNote error={kinds.error} onRetry={kinds.refetch} />}
      {kinds.data &&
        categorise(kinds.data).map((group) => {
          const items = group.kinds.filter((k) => inMenu(k.kind));
          if (!items.length) return null;
          const holdsCurrent = items.some((k) => isCurrent(k.kind));
          const open = groupOpen(menu, group.id, holdsCurrent);
          const Icon = GROUP_ICONS[group.id] ?? FolderIcon;
          if (rail)
            return (
              <DropdownMenu key={group.id}>
                <IconName name={group.title}>
                  <DropdownMenuTrigger aria-label={group.title} className={cn(iconClass, holdsCurrent && currentClass)}>
                    <Icon aria-hidden className="size-4" />
                  </DropdownMenuTrigger>
                </IconName>
                <DropdownMenuContent side="right" align="start" sideOffset={12} className="w-60 rounded-md shadow-lg">
                  <DropdownMenuLabel className="font-bold">{group.title}</DropdownMenuLabel>
                  {items.map((k) => (
                    <DropdownMenuItem key={k.kind} asChild className={cn("min-h-8 cursor-pointer", isCurrent(k.kind) && "bg-secondary font-bold")}>
                      <Link href={kindHref(k.kind)} title={k.label} aria-current={isCurrent(k.kind) ? "page" : undefined}>
                        {splitLabel(k.label).name}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            );
          return (
            <div key={group.id}>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`console-group-${group.id}`}
                onClick={() => setGroup(group.id, !open)}
                className={cn(rowClass, "cursor-pointer", holdsCurrent && "font-bold", holdsCurrent && !open && currentClass)}
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                <span className="flex-1">{group.title}</span>
                <ChevronRightIcon aria-hidden className={cn("size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none", open && "rotate-90")} />
              </button>
              <ul id={`console-group-${group.id}`} hidden={!open} className="my-0.5 ml-4.5 border-l border-border pl-2">
                {items.map((k) => (
                  <li key={k.kind}>
                    <Link
                      href={kindHref(k.kind)}
                      onClick={onNavigate}
                      title={k.label}
                      aria-current={isCurrent(k.kind) ? "page" : undefined}
                      className={cn(rowClass, isCurrent(k.kind) && currentClass)}
                    >
                      {splitLabel(k.label).name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
    </nav>
  );
}
