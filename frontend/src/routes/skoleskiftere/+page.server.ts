import { error } from "@sveltejs/kit";

import { backendUserFetcher } from "$lib/server/backendApi";
import { TOMME_LOOKUPS, type Lookups } from "$lib/skolebegynder";
import type { SkoleskifterRow } from "$lib/skoleskifter";

import type { PageServerLoad } from "./$types";


/**
 * The skoleskifter overview (draft): every active case, open and closed. The
 * tabs are filters on this one list, as on the skolebegynder overview. The
 * lookups give the caseworkers for the Sagsbehandler column (R28); without
 * them the column shows the names read-only.
 *
 * A failed list is an error page, not an empty grid — an empty overview
 * would read as "nothing to do".
 */
export const load: PageServerLoad = async (event) => {
  const api = backendUserFetcher(event);
  const [res, lookupsRes] = await Promise.all([api("/skoleskifter"), api("/lookup/all")]);

  if (!res.ok) {
    console.error("Failed to fetch skoleskiftere:", res.status);
    throw error(502, "Kunne ikke hente skoleskiftere og tilflyttere");
  }

  const lookups: Lookups = lookupsRes.ok ? { ...TOMME_LOOKUPS, ...(await lookupsRes.json()) } : TOMME_LOOKUPS;

  return { sager: (await res.json()) as SkoleskifterRow[], lookups };
};
