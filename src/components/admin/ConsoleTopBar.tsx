"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ChevronDownIcon, CircleHelpIcon, LogOutIcon, MenuIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { BrandIcon } from "@/components/icons";
import { Button } from "./Button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { roleLabels, staff, type Me } from "@/lib/staff/client";
import { cn } from "@/lib/utils";
import { HELP_FOR } from "./helpFor";
import { initials } from "./kit";
import { GlobalSearch } from "./GlobalSearch";
import { toggleMenu, useMenuState } from "./menuState";
import { RecentRecords, forgetRecent } from "./RecentRecords";
import { forgetRemembered } from "./remember";

/**
 * The console's top bar. The brand sits over the side menu (same width, only the logo when the menu is
 * shrunk to icons), then the button that shrinks it, then the search.
 * On a phone the search takes a second row. `me` is null until sign-in is complete: then only the brand shows.
 */
export function ConsoleTopBar({ me, menuOpen, onMenu }: { me: Me | null; menuOpen: boolean; onMenu: () => void }) {
  const pathname = usePathname();
  const { collapsed } = useMenuState();
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-3 px-4 py-3 md:h-14 md:flex-nowrap md:gap-x-0 md:py-0 md:pl-0">
      <div
        className={cn(
          "flex min-w-0 items-center gap-2 md:h-full md:w-60 md:shrink-0 md:overflow-hidden md:px-3.5 md:transition-[width] md:duration-200 motion-reduce:transition-none",
          me && "md:border-r md:border-border",
          collapsed && "md:w-14",
        )}
      >
        {me && (
          <Button size="icon"
            variant="ghost" className="-ml-2 size-control md:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="console-nav"
            onClick={onMenu}
          >
            {menuOpen ? <XIcon className="size-4" /> : <MenuIcon className="size-4" />}
          </Button>
        )}
        <Link href="/admin" className="inline-flex min-w-0 items-center gap-2.5" aria-label="PAP staff console">
          <BrandIcon className="size-7 shrink-0" />
          <span className={cn("leading-tight", collapsed && "md:hidden")}>
            <span className="block text-panel-title leading-tight">PAP</span>
            <span className="block text-caption whitespace-nowrap text-muted-foreground">Staff console</span>
          </span>
        </Link>
      </div>
      {me && (
        <>
          <Button size="icon"
            variant="ghost" className="hidden md:ml-3 md:inline-flex"
            aria-label={collapsed ? "Expand side menu" : "Shrink side menu"}
            title={`${collapsed ? "Expand" : "Shrink"} side menu (Ctrl+B)`}
            aria-keyshortcuts="Control+B"
            aria-expanded={!collapsed}
            aria-controls="console-nav"
            onClick={toggleMenu}
          >
            {collapsed ? <PanelLeftOpenIcon className="size-4" /> : <PanelLeftCloseIcon className="size-4" />}
          </Button>
          <div className="order-last w-full md:order-none md:w-auto md:min-w-0 md:flex-1 md:pr-8 md:pl-2">
            {/* Another page starts with an empty search. */}
            <GlobalSearch key={pathname} me={me} />
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <RecentRecords />
            <Button asChild variant="ghost" size="sm">
              <Link href={`/admin/help#${HELP_FOR[pathname] ?? "dashboard"}`} aria-label="Help">
                <CircleHelpIcon className="size-4" />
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

/**
 * Who is signed in and what they may do, with Sign out inside so it is not pressed by accident. Keyboard focus is
 * drawn on the button's own edge, so there is never a second ring around it.
 */
function AccountMenu({ me }: { me: Me }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const roles = roleLabels(me);
  const signOut = async () => {
    setBusy(true);
    try {
      // The proxy clears the cookies whatever the API answers, so only a lost connection fails here.
      await staff("auth/logout", { method: "POST" });
    } catch {
      setBusy(false);
      toast.error("You are still signed in: the console could not be reached. Try again.");
      return;
    }
    forgetRecent();
    forgetRemembered();
    // Drop what this person loaded, but keep "who is signed in" and ask it again: its 401 is what shows the sign-in page.
    queryClient.removeQueries({ queryKey: ["staff"], predicate: (q) => q.queryKey[1] !== "me" });
    await queryClient.resetQueries({ queryKey: ["staff", "me"] });
    setBusy(false);
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="ml-1 focus-visible:-outline-offset-2 desk:border desk:border-border desk:pr-2.5" disabled={busy} aria-label={`Account: ${me.display_name}`}>
          <span aria-hidden className="flex size-7 items-center justify-center rounded-sm bg-avatar text-caption font-bold">
            {initials(me.display_name)}
          </span>
          <span className="hidden max-w-48 text-left leading-tight desk:block">
            <span className="block truncate">{busy ? "Signing out…" : me.display_name}</span>
            <span className="block truncate text-caption font-normal text-muted-foreground">{roles[0] ?? "No role"}</span>
          </span>
          <ChevronDownIcon className="hidden size-4 desk:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-60 rounded-md shadow-lg">
        <DropdownMenuLabel>
          <span className="block truncate font-bold">{me.display_name}</span>
          {(roles.length ? roles : ["No role"]).map((r) => (
            <span key={r} className="block text-row-meta font-normal text-muted-foreground">
              {r}
            </span>
          ))}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="min-h-control cursor-pointer" onSelect={() => void signOut()}>
          <LogOutIcon />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
