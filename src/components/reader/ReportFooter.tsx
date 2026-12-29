import type { Lang } from "@/lib/i18n";
import { ReaderLinks } from "./ReaderLinks";

/** "Report an error" under a page that has no footnote of its own (Home, the districts). Hidden while the forms are off. */
export function ReportFooter({ lang }: { lang: Lang }) {
  return (
    <footer className="mx-auto mt-14 box-content max-w-page border-t-2 border-dashed border-line px-5 pt-6 empty:hidden desk:px-4">
      <ReaderLinks lang={lang} />
    </footer>
  );
}
