import type { Metadata } from "next";
import { NotFoundView } from "@/components/not-found/NotFoundView";
import { notFoundCopy } from "@/data/not-found";
import { v6FontClasses } from "./[lang]/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: `${notFoundCopy.pageName.en} · PAP staff console`,
  robots: { index: false, follow: false },
};

/** Unknown URLs on the console's hostname: the site's 404, pointing to /admin (the console is English only). */
export default function ConsoleNotFound() {
  return (
    <html lang="en" className={v6FontClasses}>
      <body className="flex min-h-dvh flex-col">
        <NotFoundView lang="en" consoleApp />
      </body>
    </html>
  );
}
