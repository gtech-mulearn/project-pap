import { AdminShell, NewRecord } from "@/components/admin";

type Search = Promise<{ kind?: string; field?: string; parent?: string }>;

/** Add a record of a kind (POST /staff/v1/kinds/{kind}/records); `field` + `parent` when added from inside its parent record. */
export default async function AdminNew({ searchParams }: { searchParams: Search }) {
  const { kind, field, parent } = await searchParams;
  return <AdminShell kind={kind}>{kind ? <NewRecord kind={kind} parentField={field} parent={parent} /> : <p>No kind chosen.</p>}</AdminShell>;
}
