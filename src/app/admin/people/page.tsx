import { AdminShell } from "@/components/admin";
import { PeopleList } from "@/components/admin/PeopleList";

type Search = Promise<{ q?: string; view?: string; sort?: string; page?: string; id?: string }>;

/** The People page (GET /staff/v1/people), or one person (GET /staff/v1/people/{id}) when `id` is given. */
export default async function AdminPeople({ searchParams }: { searchParams: Search }) {
  const { q = "", view = "", sort = "", page, id } = await searchParams;
  return (
    <AdminShell>
      <PeopleList search={{ q, view, sort, page: Math.max(1, Math.floor(Number(page)) || 1) }} id={id} />
    </AdminShell>
  );
}
