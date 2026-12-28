export { personFundsQuery, personOverviewQuery, personProjectsQuery, personPromisesQuery, personSourcesQuery, prefetchPersonOverview } from "./queries";
export type { CurrentOffice, PersonFund, PersonLink, PersonOverview, PersonProject, PersonPromise, PersonSource } from "./person.types";
export type { PersonPromisePage } from "./promises";
export { isLocalHead, isLocalOffice, isOffice, isWardOffice, loadOfficePage, LOCAL_HEADS, WARD_OFFICES } from "./page";
export type { OfficePageParams } from "./page";
export { loadSharedSlugPeople, sharedSlugPeople, type SharedSlugPerson } from "./shared-slug";
