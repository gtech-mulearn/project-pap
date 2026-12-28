import { AdminShell, StaffAccounts } from "@/components/admin";

/** Staff accounts and roles (GET/POST /staff/v1/users): admins only. */
export default function AdminAccounts() {
  return (
    <AdminShell>
      <StaffAccounts />
    </AdminShell>
  );
}
