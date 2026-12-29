import { AdminShell, StaffAccounts } from "@/components/admin";

type Search = Promise<{ q?: string; role?: string; status?: string; page?: string; user?: string }>;

/** Staff accounts and roles (GET/POST /staff/v1/users): admins only. `user` opens one account. */
export default async function AdminAccounts({ searchParams }: { searchParams: Search }) {
  const { q = "", role = "", status = "", page, user } = await searchParams;
  return (
    <AdminShell>
      <StaffAccounts filters={{ q, role, status, page: Math.max(1, Math.floor(Number(page)) || 1) }} user={user} />
    </AdminShell>
  );
}
