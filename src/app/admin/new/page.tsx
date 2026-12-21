import { AdminShell, NewRecord } from "@/components/admin";

type Search = Promise<{ kind?: string; field?: string; parent?: string; values?: string; source?: string; bulk?: string }>;

/**
 * Add a record of a kind. `field` + `parent` when added from inside its parent record; `values` (JSON) and `source`
 * prefill the form (a `next` offer); `bulk=1` opens the add-many form (contests for every seat, a range of wards).
 * Keyed by the address so following an offer from this page starts a fresh form.
 */
export default async function AdminNew({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const { kind, field, parent, values, source, bulk } = params;
  return (
    <AdminShell kind={kind}>
      {kind ? <NewRecord key={JSON.stringify(params)} kind={kind} parentField={field} parent={parent} values={values} source={source} bulk={bulk === "1"} /> : <p>No kind chosen.</p>}
    </AdminShell>
  );
}
