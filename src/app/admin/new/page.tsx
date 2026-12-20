import { AdminShell, NewRecord } from "@/components/admin";

type Search = Promise<{ kind?: string }>;

/** Add a record of a kind (POST /staff/v1/kinds/{kind}/records). */
export default async function AdminNew({ searchParams }: { searchParams: Search }) {
  const { kind } = await searchParams;
  return <AdminShell kind={kind}>{kind ? <NewRecord kind={kind} /> : <p>No kind chosen.</p>}</AdminShell>;
}
