// Skoleskiftere og tilflyttere (draft) — types and the rules the overview and
// the case share. The types mirror backend/app/schemas/skoleskifter.py.

import { sagHref as elevSagHref } from "$lib/elevsag";

export type SkoleskifterRow = {
  skoleskifter_id: number;
  cpr: string;
  navn: string | null;
  navne_adresse_beskyttelse: boolean | null;
  adresse_tekst: string | null;
  modersmaal: string | null;
  elevklassetrin: string | null;
  distriktsskolekode: number | null;
  distriktsskole: string | null;
  variant: Variant;
  forloeb: Forloeb;
  sagsbehandler_id: number | null;
  sagsbehandler_tekst: string | null;
  status_id: number;
  status_tekst: string;
  status_sortering: number | null;
  status_dato: string | null;
  modtaget_tidspunkt: string;
  esdh_noegle: string | null;
  esdh_url: string | null;
  skoleaar: number | null;
  indgang: Indgang;
  nuvaerende_skoletilbud: string | null;
  udslusningsdato: string | null;
  nuvaerende_kommune: string | null;
  oensket_skolekode: number | null;
  oensket_skole: string | null;
  nuvaerende_skolekode: number | null;
  nuvaerende_skole: string | null;
  klassetrin_ansoegning: string | null;
  flytning: boolean | null;
  flyttedato: string | null;
  kommende_adresse: string | null;
  modersmaal_foraelder: string | null;
  modersmaal_skole: string | null;
  soeskende_paa_skolen: boolean | null;
  soeskende_klasse: string | null;
  skolens_afgoerelse: string | null;
  andet_modersmaal: boolean | null;
  dato_forespoergsel_skole: string | null;
  dato_svar_skole: string | null;
  skolens_sprogvurdering: SkolensSprogvurdering | null;
  dato_indkaldelse_screening: string | null;
  screeningsdato: string | null;
  samlet_resultat: string | null;
  ledig_plads: boolean | null;
  kontaktet_skole_matrikel_id: number | null;
  kontaktet_skole: string | null;
  dato_kontakt_skole: string | null;
  midlertidigt_skoletilbud_matrikel_id: number | null;
  midlertidigt_skoletilbud: string | null;
  start_visitationsklasse: string | null;
  skoletilbud_matrikel_id: number | null;
  skoletilbud_matrikel: string | null;
  skoletilbudstype_id: number | null;
  skoletilbudstype_tekst: string | null;
  dato_skoletilbud: string | null;
  klassetrin: string | null;
  bemaerkning: string | null;
  ppr_sendt_dato: string | null;
  afsluttet_dato: string | null;
  /** Reopened: stays open as "Genåbnet" until the offer changes (R32). */
  genaabnet: boolean;
  optagelsesbrev_sendt: string | null;
  sprogstoettebrev_sendt: string | null;
  partshoeringsbrev_sendt: string | null;
  krav_paa_befordring: boolean | null;
  befordring_bemaerkning: string | null;
  ventetid_dage: number | null;
  dage_hos_ppr: number | null;
  updated_at: string;
  updated_by: string;
};

export type SkoleskifterDetail = SkoleskifterRow & {
  nuvaerende_skole_tekst: string | null;
  ansoegningsdata: string | null;
  begrundelse: string | null;
  point_1: number | null;
  resultat_1: string | null;
  point_2: number | null;
  resultat_2: string | null;
  point_3: number | null;
  resultat_3: string | null;
  start_visitationsklasse: string | null;
  spor: string | null;
  created_at: string;
  created_by: string;
};

export type Soeskende = {
  cpr: string;
  adresseringsnavn: string | null;
  navne_adresse_beskyttelse: boolean | null;
  skole_navn: string | null;
  /**
   * R6, not sent by the backend yet. The first day of the sibling's unbroken
   * stay at skole_navn, and whether that gives this child søskendegaranti
   * there (started before 1/8 2025 and still at the school). Missing or null:
   * the table shows what it has.
   */
  skole_startdato?: string | null;
  soeskendegaranti?: boolean | null;
  elevklassetrin: string | null;
  sager: { omraade: string; beskrivelse: string; status_tekst: string; skoletilbud: string | null; dato: string }[];
};

/**
 * The three kinds of case. The robot sets it from the form; the caseworker
 * can correct it. They follow two flows (PUF, 2026-11; migration 007):
 * - Skoleskift internt: between two Aarhus folkeskoler — the intern flow,
 *   where the school assesses the Danish.
 * - Skoleskift eksternt (e.g. from a private school) and Tilflytter (new to
 *   Aarhus Kommune): the ekstern flow, where PUF screens the child.
 */
export type Variant = "Tilflytter" | "Skoleskift internt" | "Skoleskift eksternt";

export const VARIANTER: Variant[] = ["Skoleskift internt", "Skoleskift eksternt", "Tilflytter"];

/** The case's flow: view_Skoleskiftere.forloeb. */
export type Forloeb = "Intern" | "Ekstern";

/** The school's reply in the intern flow (CK_Skoleskifter_skolens_sprogvurdering). */
export type SkolensSprogvurdering = "Afventer optagelse i Sprog+" | "Fortsat behov for sprogstøtte";

export const SKOLENS_SPROGVURDERINGER: SkolensSprogvurdering[] = [
  "Afventer optagelse i Sprog+",
  "Fortsat behov for sprogstøtte"
];

/** An earlier language assessment of the child, for the case's history strip. */
export type TidligereScreening = {
  kilde: string;
  dato: string | null;
  resultat: string | null;
  detalje: string | null;
};

/** The school an alternative is asked to answer within (PUF: "to dage"). */
export const SVARFRIST_DAGE = 2;

/**
 * How the case came (migration 005): straight from the parents when the
 * child is in modtagelsesklasse, else through the receiving school's form
 * (tilflytter til distriktet / ledig plads, and not Danish mother tongue).
 */
export type Indgang = "Modtagelsesklasse" | "Via skolen";

/**
 * The screening result meaning age-appropriate Danish. In the ekstern flow it
 * no longer closes the case on its own: the admission letter goes first, then
 * the caseworker closes it (PUF, 2026-11).
 */
export const ALDERSSVARENDE = "Alderssvarende dansk";

/** The statuses a caseworker sets; usp_recalculate_skoleskifter_status derives the rest. */
export const MANUELLE_STATUSSER = ["Ny", "Sendt til PPR"] as const;

export const AFSLUTTET = "Afsluttet";

/** Waiting longer than this is marked on the overview (the sketch's "14 dage"). */
export const VENTETID_GRAENSE = 14;


// -----------------------------
// Tabs
// -----------------------------

export type Fane = "skoleskiftere" | "tilflyttere" | "hos-ppr" | "afsluttede";

// The two flows first, then the cases with PPR ("hvor lang tid sagen har
// ligget hos PPR"). Closed cases last. R28 (Q89, Q100): the first two tabs
// follow the flows, so "Skoleskift eksternt" (PUF screens the child, as for
// a tilflytter) is with the tilflyttere, and the names say which types each
// holds. The ids are the old ones, so links
// and the filters remembered per tab keep working.
export const FANER: { id: Fane; label: string }[] = [
  { id: "skoleskiftere", label: "Interne skift" },
  { id: "tilflyttere", label: "Eksterne skift og tilflyttere" },
  { id: "hos-ppr", label: "Hos PPR" },
  { id: "afsluttede", label: "Afsluttede" }
];

/** Which cases a tab shows. */
export function iFane(row: SkoleskifterRow, fane: Fane): boolean {
  const aaben = row.status_tekst !== AFSLUTTET;
  switch (fane) {
    case "skoleskiftere":
      return aaben && row.variant === "Skoleskift internt";
    case "tilflyttere":
      return aaben && row.variant !== "Skoleskift internt";
    case "hos-ppr":
      return aaben && row.status_tekst === "Sendt til PPR";
    case "afsluttede":
      return !aaben;
  }
}

export function faneFraQuery(value: string | null): Fane {
  return FANER.some((f) => f.id === value) ? (value as Fane) : "skoleskiftere";
}

/** Where a case opens: the child's "Aktiv sag" tab while open, else its afgørelse. */
export function sagHref(row: { skoleskifter_id: number; cpr: string; status_tekst: string }): string {
  return elevSagHref(row.cpr, "skoleskifter", row.skoleskifter_id, row.status_tekst);
}
