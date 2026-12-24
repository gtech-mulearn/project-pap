import { AdminShell, RecordView } from "@/components/admin";

type Search = Promise<{ id?: string; edit?: string }>;

/** One record: values, verification and publication status, history; edit, verify, withdraw or restore it. */
export default async function AdminRecord({ searchParams }: { searchParams: Search }) {
  const { id, edit } = await searchParams;
  return <AdminShell>{id ? <RecordView key={`${id}/${edit}`} id={id} edit={edit === "1"} /> : <p>No record chosen.</p>}</AdminShell>;
}
