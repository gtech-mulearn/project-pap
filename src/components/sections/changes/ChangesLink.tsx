import Link from "next/link";
import { localePath, t, type Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** "What changed": one record's part of the change log (#114). Not loaded ahead, or every record page would ask the API for it. */
export function ChangesLink({ lang, id, className }: { lang: Lang; id: string; className?: string }) {
  return (
    <Link href={localePath(lang, routes.changes({ id }))} prefetch={false} className={cn("w-fit py-1 hover:underline", className)}>
      {t(lang, "changes.title")}
    </Link>
  );
}
