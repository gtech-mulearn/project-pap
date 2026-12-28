import { AdminShell, ReaderFeedback } from "@/components/admin";

type Search = Promise<{ state?: string; type?: string; offset?: string; ref?: string }>;

/** Readers' messages (GET /staff/v1/reports, §36): every staff role reads; editors and admins reply, check and close. */
export default async function AdminReports({ searchParams }: { searchParams: Search }) {
  const { state = "", type = "", offset, ref } = await searchParams;
  return (
    <AdminShell>
      <ReaderFeedback filters={{ state, type, offset: Math.max(0, Number(offset) || 0) }} reference={ref} />
    </AdminShell>
  );
}
