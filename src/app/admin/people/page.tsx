import { AdminShell } from "@/components/admin";
import { PeopleList } from "@/components/admin/PeopleList";

type Search = Promise<{ id?: string }>;

/** The People page (GET /staff/v1/people), or one person (GET /staff/v1/people/{id}) when `id` is given. */
export default async function AdminPeople({ searchParams }: { searchParams: Search }) {
  const { id } = await searchParams;
  return (
    <AdminShell>
      <PeopleList id={id} />
    </AdminShell>
  );
}
