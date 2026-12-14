import { backendUserFetcher } from "$lib/server/backendApi";
import type { SkolebegynderRow } from "$lib/skolebegynder";
import type { SkoleskifterRow } from "$lib/skoleskifter";
import { allesprogvurderinger, dsascreeninger, type HhVurdering } from "$lib/sprogvurderinger";

import type { PageServerLoad } from "./$types";


/**
 * The Tidligere sprogvurderinger tab (R30): the child's assessments from
 * Hjernen og Hjertet (Elev_Sprogvurdering) and DSA's own screenings on the
 * child's cases, newest first. `hentet` is false when any of the three could
 * not be read, so the page does not pass off a partial list as the whole.
 */
export const load: PageServerLoad = async (event) => {
  const api = backendUserFetcher(event);
  const cpr = event.params.cpr;

  const [historikRes, skolebegynderRes, skoleskifterRes] = await Promise.all([
    api(`/citizen/stamdata/${cpr}/historik`),
    api(`/skolebegynder/elev/${cpr}`),
    api(`/skoleskifter/elev/${cpr}`)
  ]);

  const historik = historikRes.ok ? await historikRes.json() : null;
  const hh: HhVurdering[] = historik?.sprogvurderinger ?? [];
  const skolebegynder: SkolebegynderRow[] = skolebegynderRes.ok ? await skolebegynderRes.json() : [];
  const skoleskifter: SkoleskifterRow[] = skoleskifterRes.ok ? await skoleskifterRes.json() : [];

  return {
    vurderinger: allesprogvurderinger(hh, dsascreeninger(skolebegynder, skoleskifter)),
    hentet: historikRes.ok && skolebegynderRes.ok && skoleskifterRes.ok
  };
};
