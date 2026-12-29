"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ChevronDownIcon, CircleHelpIcon, LogOutIcon, MenuIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BrandIcon } from "@/components/icons";
import { Button } from "@/components/ui";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { roleLabels, staff, type Me } from "@/lib/staff/client";
import { cn } from "@/lib/utils";
import { HELP_FOR } from "./ConsoleHelp";
import { GlobalSearch } from "./GlobalSearch";
import { toggleMenu, useMenuState } from "./menuState";
import { RecentRecords, forgetRecent } from "./RecentRecords";

/**
 * The console's top bar. The brand sits over the side menu (same width, only the logo when the menu is
 * shrunk to icons), then the button that shrinks it, then the search.
 * On a phone the search takes a second row. `me` is null until sign-in is complete: then only the brand shows.
 */
export function ConsoleTopBar({ me, menuOpen, onMenu }: { me: Me | null; menuOpen: boolean; onMenu: () => void }) {
  const pathname = usePathname();
  const { collapsed } = useMenuState();
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-3 px-4 py-3 md:h-16 md:flex-nowrap md:gap-x-0 md:py-0 md:pl-0">
      <div
        className={cn(
          "flex min-w-0 items-center gap-2 md:h-full md:w-64 md:shrink-0 md:overflow-hidden md:border-r-2 md:border-border md:px-3.5 md:transition-[width] md:duration-200 motion-reduce:transition-none",
          collapsed && "md:w-16",
        )}
      >
        {me && (
          <Button
            variant="ghost"
            size="icon"
            className="-ml-2 size-11 md:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="console-nav"
            onClick={onMenu}
          >
            {menuOpen ? <XIcon className="size-5" /> : <MenuIcon className="size-5" />}
          </Button>
        )}
        <Link href="/admin" className="inline-flex min-w-0 items-center gap-2.5" aria-label="PAP staff console">
          <BrandIcon className="size-8 shrink-0" />
          <span className={cn("leading-tight", collapsed && "md:hidden")}>
            <span className="block text-brand">PAP</span>
            <span className="block text-row-meta whitespace-nowrap text-muted-foreground">Staff console</span>
          </span>
        </Link>
      </div>
      {me && (
        <>
          <Button
            variant="ghost"
            size="icon"
            className="hidden size-11 md:ml-2 md:inline-flex"
            aria-label={collapsed ? "Expand side menu" : "Shrink side menu"}
            title={`${collapsed ? "Expand" : "Shrink"} side menu (Ctrl+B)`}
            aria-keyshortcuts="Control+B"
            aria-expanded={!collapsed}
            aria-controls="console-nav"
            onClick={toggleMenu}
          >
            {collapsed ? <PanelLeftOpenIcon className="size-5" /> : <PanelLeftCloseIcon className="size-5" />}
          </Button>
          <div className="order-last w-full md:order-none md:w-auto md:min-w-0 md:flex-1 md:pr-8 md:pl-2">
            <GlobalSearch />
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <RecentRecords />
            <Button asChild variant="ghost" className="h-11 px-3 text-note">
              <Link href={`/admin/help#${HELP_FOR[pathname] ?? "dashboard"}`} aria-label="Help">
                <CircleHelpIcon className="size-5" />
                <span className="hidden desk:inline">Help</span>
              </Link>
            </Button>
            <AccountMenu me={me} />
          </div>
        </>
      )}
    </div>
  );
}

/** "Admin 2" → "A2", "Nia Thomas" → "NT". */
export const initials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((w) => [...w][0]).join("").toUpperCase() || "?";
};

/**
 * Who is signed in and what they may do, with Sign out inside so it is not pressed by accident. Keyboard focus thickens
 * the button's own border (the avatar's on a phone) instead of drawing a second ring around it.
 */
function AccountMenu({ me }: { me: Me }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const roles = roleLabels(me);
  const signOut = async () => {
    setBusy(true);
    // The proxy clears the cookies whatever the API answers.
    await staff("auth/logout", { method: "POST" }).catch(() => null);
    forgetRecent();
    queryClient.clear();
    await queryClient.resetQueries({ queryKey: ["staff"] });
    setBusy(false);
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="group ml-1 h-12 gap-2.5 px-1 text-note focus-visible:outline-none desk:border-2 desk:border-border desk:pr-3 desk:focus-visible:outline-3 desk:focus-visible:-outline-offset-2 desk:focus-visible:outline-solid" disabled={busy} aria-label={`Account: ${me.display_name}`}>
          <span aria-hidden className="flex size-9 items-center justify-center rounded-full border-2 border-border bg-avatar text-badge group-focus-visible:border-3 desk:group-focus-visible:border-2">
            {initials(me.display_name)}
          </span>
          <span className="hidden max-w-48 text-left leading-tight desk:block">
            <span className="block truncate">{busy ? "Signing out…" : me.display_name}</span>
            <span className="block truncate text-row-meta font-normal text-muted-foreground">{roles[0] ?? "No role"}</span>
          </span>
          <ChevronDownIcon className="hidden size-4 desk:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={12} className="w-64 border-2 border-border">
        <DropdownMenuLabel>
          <span className="block truncate font-bold">{me.display_name}</span>
          {(roles.length ? roles : ["No role"]).map((r) => (
            <span key={r} className="block text-row-meta font-normal text-muted-foreground">
              {r}
            </span>
          ))}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="min-h-11 cursor-pointer" onSelect={() => void signOut()}>
          <LogOutIcon />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
