import { AdminShell, SheetUpload } from "@/components/admin";

/** Data sheet upload: check, then upload (POST /staff/v1/collection-uploads/check and /collection-uploads). */
export default function AdminUpload() {
  return (
    <AdminShell>
      <SheetUpload />
    </AdminShell>
  );
}
