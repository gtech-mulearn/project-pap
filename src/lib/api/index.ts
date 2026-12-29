/**
 * The PAP API layer, one import path for pages and features: "@/lib/api". Server-side only (the API sends no CORS
 * headers); client components must not import it. Internals (client, other services, adapters/common) stay unexported.
 */
export * from "./types";
export { ApiError } from "./client";
export { localizeFact, officeTermRange } from "./format";
export { electionKind, electionView, peopleQuery } from "./elections";
export { findPlaceBySlug, getPlace } from "./services";
export { loadBrowse, loadDistrict, type BrowseData } from "./adapters/browse";
export { loadPlace, loadWard } from "./adapters/places";
export { loadPerson, type LivePerson } from "./adapters/person";
export { loadProjects, type LiveProjectRow, type LiveProjects } from "./adapters/projects";
export { loadSearch, MIN_QUERY_LENGTH } from "./adapters/search";
export { loadSourceRecord, type LiveSourceRecord } from "./adapters/source";
export {
  financialYear,
  loadDeclaration,
  loadFunds,
  loadManifesto,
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
  type RecordPerson,
  type RecordStatus,
  type SiteCheck,
} from "./adapters/records";
