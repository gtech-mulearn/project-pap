import { AdminShell, UnverifiedQueue } from "@/components/admin";

type Search = Promise<{ kind?: string }>;

/** The checker's work queue (GET /staff/v1/unverified). */
export default async function AdminQueue({ searchParams }: { searchParams: Search }) {
  const { kind } = await searchParams;
  return (
    <AdminShell>
      <UnverifiedQueue kind={kind ?? ""} />
    </AdminShell>
  );
}
