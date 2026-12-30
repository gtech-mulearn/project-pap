import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConsoleQueryProvider } from "@/components/admin/ConsoleQueryProvider";
import { Toaster } from "@/components/ui";
import { cn } from "@/lib/utils";
import "../globals.css";
import { v6FontClasses } from "../[lang]/fonts";

/** The staff console (API reference Part 3): its own root, outside the public site's language routes. */
export const metadata: Metadata = { title: "PAP staff console", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={cn("console", v6FontClasses)}>
      <body className="min-h-dvh bg-background text-foreground">
        <ConsoleQueryProvider>
          <AdminShell>{children}</AdminShell>
        </ConsoleQueryProvider>
        <Toaster position="bottom-center" />
      </body>
    </html>
  );
}
