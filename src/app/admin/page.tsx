import { AdminShell, Dashboard, RecordFinder } from "@/components/admin";

type Search = Promise<{ kind?: string; q?: string }>;

/** The dashboard, or one kind's page: search it, add one (GET /staff/v1/kinds, /kinds/{kind}/records?q=). */
export default async function AdminHome({ searchParams }: { searchParams: Search }) {
  const { kind, q } = await searchParams;
  return <AdminShell kind={kind}>{kind ? <RecordFinder kind={kind} q={q ?? ""} /> : <Dashboard />}</AdminShell>;
}
