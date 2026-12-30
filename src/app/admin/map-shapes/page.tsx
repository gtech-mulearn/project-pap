import { MapShapes } from "@/components/admin/MapShapes";
import { MapUploadView } from "@/components/admin/MapUploadView";

type Search = Promise<{ id?: string }>;

/** The files of map shapes (GET and POST /staff/v1/map-uploads), or one of them (`?id=`). */
export default async function AdminMapShapes({ searchParams }: { searchParams: Search }) {
  const { id } = await searchParams;
  return id ? <MapUploadView key={id} id={id} /> : <MapShapes />;
}
