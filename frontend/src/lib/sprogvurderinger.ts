/**
 * A child's earlier language assessments (R30): the student page's tab
 * "Tidligere sprogvurderinger", and the skoleskifter case's box of earlier
 * screenings (until R14 replaces it with the tab).
 *
 * Two sources (Q96):
 *   - Hjernen og Hjertet, from Elev_Sprogvurdering (migration 011), filled by
 *     a SAS job (Q97);
 *   - DSA's own screenings: the skolebegynder screening and the result of
 *     other skoleskifter cases. They live on the cases and are read from there.
 * Periods with sprogstøtte are not assessments and are left out (Q96).
 */

import { percentil, skoleaarTekst, type SkolebegynderRow } from "$lib/skolebegynder";
import type { SkoleskifterRow, TidligereScreening } from "$lib/skoleskifter";

/** A row of Elev_Sprogvurdering, as /citizen/stamdata/{cpr}/historik sends it. */
export type HhVurdering = {
  sprogvurdering_id: number;
  kilde: string;
  dato: string;
  materiale: string | null;
  resultat: string | null;
};

/** One line on the tab, whichever source it is from. */
export type Sprogvurdering = {
  kilde: string;
  dato: string | null;
  /** What was assessed: "Sprogvurdering 3 år", "Skolebegynder 2026/27", … */
  materiale: string | null;
  resultat: string | null;
  detalje: string | null;
};

export const DSA_KILDE = "DSA";

const nyestefoerst = <T extends { dato: string | null }>(a: T, b: T) => (b.dato ?? "").localeCompare(a.dato ?? "");

/**
 * DSA's own screenings of the child, newest first. `udenid` leaves out the
 * skoleskifter case being shown, so its own result is not listed as an
 * earlier one.
 */
export function dsascreeninger(
  skolebegynder: SkolebegynderRow[],
  skoleskifter: SkoleskifterRow[],
  udenid: number | null = null
): TidligereScreening[] {
  return [
    ...skolebegynder
      .filter((b) => b.screeningsdato || b.samlet_resultat)
      .map((b) => ({
        kilde: `Skolebegynder ${skoleaarTekst(b.skoleaar)}`,
        dato: b.screeningsdato,
        resultat: b.puf_screeningsresultat ?? b.samlet_resultat,
        detalje:
          b.of_percentil !== null || b.sf_percentil !== null
            ? `Ordforråd ${percentil(b.of_percentil)} · Sprogforståelse ${percentil(b.sf_percentil)}`
            : null
      })),
    ...skoleskifter
      .filter((x) => x.skoleskifter_id !== udenid && (x.screeningsdato || x.samlet_resultat || x.skolens_sprogvurdering))
      .map((x) => ({
        kilde: `${x.variant}, modtaget ${x.modtaget_tidspunkt.slice(0, 4)}`,
        dato: x.screeningsdato ?? x.dato_svar_skole,
        resultat: x.samlet_resultat ?? x.skolens_sprogvurdering,
        detalje: null
      }))
  ].sort(nyestefoerst);
}

/** Every assessment for the tab, newest first; undated ones last. */
export function allesprogvurderinger(hh: HhVurdering[], dsa: TidligereScreening[]): Sprogvurdering[] {
  return [
    ...hh.map((h) => ({ kilde: h.kilde, dato: h.dato, materiale: h.materiale, resultat: h.resultat, detalje: null })),
    ...dsa.map((d) => ({ kilde: DSA_KILDE, dato: d.dato, materiale: d.kilde, resultat: d.resultat, detalje: d.detalje }))
  ].sort(nyestefoerst);
}
