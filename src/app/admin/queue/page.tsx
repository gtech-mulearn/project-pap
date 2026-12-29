import { AdminShell, UnverifiedQueue } from "@/components/admin";

type Search = Promise<{ kind?: string }>;

/** The checker's work queue (GET /staff/v1/unverified). */
export default async function AdminQueue({ searchParams }: { searchParams: Search }) {
  const { kind } = await searchParams;
  return (
    <AdminShell>
      {/* Another kind starts afresh: page 1, nothing ticked, no filters. */}
      <UnverifiedQueue key={kind ?? ""} kind={kind ?? ""} />
    </AdminShell>
  );
}
