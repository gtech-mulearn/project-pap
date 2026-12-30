import { MergePeople } from "@/components/admin/MergePeople";

/** Merging people stored twice (/staff/v1/merges and /staff/v1/merge-queue, §34). */
export default function AdminMerges() {
  return <MergePeople />;
}
