import { backendUserFetcher } from "$lib/server/backendApi";

import type { PageServerLoad } from "./$types";


/**
 * The Institutionshistorik tab (R24): the child's rows in
 * Elev_Dagtilbudshistorik and Elev_Skolehistorik, each newest first (the
 * page shows them oldest first).
 */
export const load: PageServerLoad = async (event) => {
  const res = await backendUserFetcher(event)(`/citizen/stamdata/${event.params.cpr}/historik`);
  const historik = res.ok ? await res.json() : null;

  return {
    dagtilbudshistorik: (historik?.dagtilbudshistorik ?? []) as any[],
    skolehistorik: (historik?.skolehistorik ?? []) as any[],
    hentet: res.ok
  };
};
