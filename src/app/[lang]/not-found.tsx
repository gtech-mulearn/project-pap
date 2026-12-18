import { NotFoundView } from "@/components/not-found/NotFoundView";
import { getLang } from "@/lib/get-lang";

/** notFound() on a v6 page (a person, place or district with no record): the v6 404 inside the site's header and footer. */
export default async function NotFound() {
  return <NotFoundView lang={await getLang()} />;
}
