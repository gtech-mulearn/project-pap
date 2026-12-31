/**
 * The PAP API layer, one import path for pages and features: "@/lib/api". Server-side only (the API sends no CORS
 * headers); client components must not import it. Internals (client, other services, adapters/common) stay unexported.
 */
export * from "./types";
export { localizeFact } from "./format";
export { electionView } from "./elections";
export { findPlaceBySlug, getPlace } from "./services";
export { loadDistrict } from "./adapters/browse";
export { loadPlace, loadWard } from "./adapters/places";
export { loadPerson } from "./adapters/person";
export { loadSourceRecord, type LiveSourceRecord } from "./adapters/source";
export {
  loadDeclaration,
  loadFunds,
  loadManifesto,
  loadProfileDeclaration,
  loadProject,
  loadPromise,
  loadPromiseById,
  type FundBar,
  type LiveDeclaration,
  type LiveFunds,
  type LiveManifesto,
  type LiveProject,
  type LivePromise,
  type ManifestoRow,
  type ProfileDeclaration,
  type RecordPerson,
  type RecordStatus,
} from "./adapters/records";
