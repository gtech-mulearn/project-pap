"use server";

import { loadPersonFunds } from "./funds";
import { loadPersonOverview } from "./person";
import { loadPersonProjects } from "./projects";
import { loadPersonPromises } from "./promises";
import { loadPersonSources } from "./sources";

/** The API sends no CORS headers, so the browser asks for a person through these Server Functions. */
export async function fetchPersonOverview(slug: string) {
  return loadPersonOverview(slug);
}

export async function fetchPersonPromises(slug: string) {
  return loadPersonPromises(slug);
}

export async function fetchPersonProjects(slug: string) {
  return loadPersonProjects(slug);
}

export async function fetchPersonFunds(slug: string) {
  return loadPersonFunds(slug);
}

export async function fetchPersonSources(slug: string) {
  return loadPersonSources(slug);
}
