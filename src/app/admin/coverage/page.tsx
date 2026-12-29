import { CoverageRegister } from "@/components/admin/CoverageRegister";

type Search = Promise<{ place?: string }>;

/** The coverage register: every place (GET /staff/v1/coverage/grid) and one place (GET and PUT /staff/v1/coverage). */
export default async function AdminCoverage({ searchParams }: { searchParams: Search }) {
  const { place } = await searchParams;
  return <CoverageRegister place={place} />;
}
