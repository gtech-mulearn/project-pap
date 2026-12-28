import { AdminShell } from "@/components/admin";
import { ConsoleHelp } from "@/components/admin/ConsoleHelp";

/** How each console page works, and the words it uses (D35). */
export default function AdminHelp() {
  return (
    <AdminShell>
      <ConsoleHelp />
    </AdminShell>
  );
}
