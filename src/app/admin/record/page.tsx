import { AdminShell, RecordView } from "@/components/admin";

type Search = Promise<{ id?: string }>;

/** One record: values, verification and publication status, history; edit, verify, withdraw or restore it. */
export default async function AdminRecord({ searchParams }: { searchParams: Search }) {
  const { id } = await searchParams;
  return <AdminShell>{id ? <RecordView id={id} /> : <p>No record chosen.</p>}</AdminShell>;
}
