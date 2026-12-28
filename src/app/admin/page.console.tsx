import { AdminShell, Dashboard, RecordFinder } from "@/components/admin";

type Search = Promise<{ kind?: string }>;

/** The dashboard, or one kind's table; the table keeps its search, filters, sort and page in the address (GET /staff/v1/kinds/{kind}/records). */
export default async function AdminHome({ searchParams }: { searchParams: Search }) {
  const { kind } = await searchParams;
  return <AdminShell kind={kind}>{kind ? <RecordFinder key={kind} kind={kind} /> : <Dashboard />}</AdminShell>;
}
