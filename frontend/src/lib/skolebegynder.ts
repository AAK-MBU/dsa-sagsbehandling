// Skolebegynderscreeninger — types and the rules the overview, the case page
// and the CSV export share.
//
// The types mirror backend/app/schemas/skolebegynder.py. The tab rule lives
// here once, so the page and the export cannot disagree about which cases a
// tab holds (the same lesson as befordringssystemet's revurderingFilter).

export type SkolebegynderRow = {
  skolebegynder_id: number;
  cpr: string;
  skoleaar: number;
  navn: string | null;
  navne_adresse_beskyttelse: boolean | null;
  adresse_tekst: string | null;
  koen: string | null;
  modersmaal: string | null;
  tilflyttet_dk_dato: string | null;
  ppr_status: boolean | null;
  status_id: number;
  status_tekst: string;
  status_sortering: number | null;
  status_dato: string | null;
  modtaget_tidspunkt: string;
  screening_booket_tidspunkt: string | null;
  screeningsdato: string | null;
  samlet_resultat: string | null;
  puf_screeningsresultat: string | null;
  sprogstoettebehov: boolean | null;
  of_percentil: number | null;
  sf_percentil: number | null;
  navn_konsulent: string | null;
  dagtilbud: string | null;
  dagtilbud_afdeling: string | null;
  distriktsskolekode: number | null;
  distriktsskole: string | null;
  oensket_skolekode: number | null;
  oensket_skole: string | null;
  oensket_skolekode_2: number | null;
  oensket_skole_2: string | null;
  /** R33: every school a sibling goes to now or will go to, from borgerdata; "A, B". */
  soeskende_skole: string | null;
  /** R33: a sibling goes to, or will go to, ønske 1 or 2. */
  soeskende_paa_oensket_skole: boolean;
  ansoeger_anden_skole: boolean | null;
  skoletilbud_matrikel_id: number | null;
  skoletilbud_matrikel: string | null;
  skoletilbud_skolekode: number | null;
  skoletilbudstype_id: number | null;
  skoletilbudstype_tekst: string | null;
  skoleplaceringsaarsag_id: number | null;
  skoleplaceringsaarsag_tekst: string | null;
  brevskabelon_id: number | null;
  brevskabelon_tekst: string | null;
  krav_paa_befordring: boolean | null;
  gaaafstand_distriktsskole_km: number | null;
  gaaafstand_oensket_skole_km: number | null;
  gaaafstand_skoletilbud_km: number | null;
  afklaring: string | null;
  bemaerkning: string | null;
  sagsbehandlingsdato: string | null;
  afsluttet_dato: string | null;
  /** Reopened: does not close itself until skoletilbud, type or befordring changes (R18). */
  genaabnet: boolean;
  skoler_afviger: boolean;
  aabne_aendringer: number;
  updated_at: string;
  updated_by: string;
};

export type SkolebegynderDetail = SkolebegynderRow & {
  testtype: string | null;
  alder_mdr: number | null;
  gennemfoert: boolean | null;
  afbrudt: boolean | null;
  screening_noter: string | null;
  of_besvaret: number | null;
  of_ubesvaret: number | null;
  of_korrekt: number | null;
  of_forkert: number | null;
  of_korrekt_ratio: number | null;
  of_score: number | null;
  of_score_alt: string | null;
  sf_besvaret: number | null;
  sf_ubesvaret: number | null;
  sf_korrekt: number | null;
  sf_forkert: number | null;
  sf_korrekt_ratio: number | null;
  sf_korrekt_ratio_ori: number | null;
  sf_score: number | null;
  sf_score_alt: string | null;
  dagtilbud_afdeling_adresse: string | null;
  email_pl: string | null;
  email_distriktsskole: string | null;
  journalfil_dannet: string | null;
  graffil_dannet: string | null;
  created_at: string;
  created_by: string;
};

export type AendringRow = {
  aendring_id: number;
  skolebegynder_id: number;
  cpr: string;
  skoleaar: number;
  navn: string | null;
  navne_adresse_beskyttelse: boolean | null;
  adresse_tekst: string | null;
  distriktsskole: string | null;
  aendringsaarsag_id: number;
  aendringsaarsag_tekst: string;
  aendringsaarsag_sortering: number | null;
  beskrivelse: string | null;
  registreret_tidspunkt: string;
  status_tekst: string;
};

export type LookupOption = { id: number; label: string; fagomraade_id?: number | null; skolekode?: number };

export type Lookups = {
  fagomraader: LookupOption[];
  status: LookupOption[];
  skoletilbudstyper: LookupOption[];
  skoleplaceringsaarsager: LookupOption[];
  brevskabeloner: LookupOption[];
  aendringsaarsager: LookupOption[];
  skolematrikel: LookupOption[];
  skoler: LookupOption[];
  /** Caseworkers a case can be assigned to (migration 007). */
  sagsbehandlere: LookupOption[];
};

export const TOMME_LOOKUPS: Lookups = {
  fagomraader: [],
  status: [],
  skoletilbudstyper: [],
  skoleplaceringsaarsager: [],
  brevskabeloner: [],
  aendringsaarsager: [],
  skolematrikel: [],
  skoler: [],
  sagsbehandlere: []
};

/** The fields a caseworker may edit — SkolebegynderUpdateRequest. */
export type SkolebegynderFelter = {
  puf_screeningsresultat?: string | null;
  skoletilbud_matrikel_id?: number | null;
  skoletilbudstype_id?: number | null;
  skoleplaceringsaarsag_id?: number | null;
  brevskabelon_id?: number | null;
  krav_paa_befordring?: boolean | null;
  afklaring?: string | null;
  bemaerkning?: string | null;
  sagsbehandlingsdato?: string | null;
};


// -----------------------------
// Tabs
// -----------------------------

export type Fane =
  | "overblik"
  | "naermere-afklaring"
  | "henviste-elever"
  | "basisundervisning"
  | "ikke-screenet"
  | "aendringer";

// Ordered by how much the caseworker has to DO in each, not by process step:
// Overblik (the decision) -> Nærmere afklaring (waiting on PUF — the work
// queue) -> Henviste elever (befordring to settle, R22) -> Basisundervisning
// (R7) -> Ændringer (a decision may need reviewing) -> Ikke screenet (mostly
// waiting on the screening in SX). The skolebegynder sketch also puts
// Ændringer next to Overblik and Ikke screenet last.
export const FANER: { id: Fane; label: string }[] = [
  { id: "overblik", label: "Overblik" },
  { id: "naermere-afklaring", label: "Nærmere afklaring" },
  { id: "henviste-elever", label: "Henviste elever" },
  { id: "basisundervisning", label: "Basisundervisning" },
  { id: "aendringer", label: "Ændringer" },
  { id: "ikke-screenet", label: "Ikke screenet" }
];

/** Statuses on the Overblik tab: every screened child ("Alle screenet"). */
const OVERBLIK_STATUSSER = new Set(["Screening afviklet", "Skoleplaceret", "Afsluttet"]);

/** Statuses on the Ikke screenet tab: on the list, with or without a booking. */
const IKKE_SCREENET_STATUSSER = new Set(["Potentiel skolestarter", "Tid booket"]);

/**
 * SX's samlet_resultat when the screening alone cannot decide; PUF then
 * assesses the child. Spelled as in the SX export.
 */
export const NAERMERE_AFKLARING = "Nærmere afklaring";

/**
 * The result for a child with no Danish (SAS's rule 1, "intet dansk"), from
 * SAS in samlet_resultat or set by PUF as Samlet vurdering. Spelled as SAS
 * writes it.
 */
export const basisundervisning = "Basisundervisning i dansk";

/** The skoletilbudstype of a child referred to a school other than the district's. */
export const henvist = "Henvist til anden skole end distriktsskolen";

/**
 * Why an open case is not closed by itself, or null when nothing holds it
 * open (R18). The rule itself is the status procedure's; this only explains
 * the two cases it keeps open on purpose: a reopened case (Q36) and a henvist
 * case with no decision on befordring yet (Q34).
 */
export function hvorforIkkeAfsluttet(
  sag: Pick<SkolebegynderRow, "status_tekst" | "genaabnet" | "skoletilbudstype_tekst" | "krav_paa_befordring">
): string | null {
  if (sag.status_tekst === "Afsluttet") return null;
  if (sag.genaabnet) {
    return "Sagen er genåbnet og afsluttes ikke automatisk, før skoletilbud, skoletilbudstype eller krav på befordring ændres. Er afgørelsen uændret, så afslut sagen selv.";
  }
  if (sag.status_tekst === "Skoleplaceret" && sag.skoletilbudstype_tekst === henvist && sag.krav_paa_befordring === null) {
    return "Henvist elev: sagen afsluttes automatisk, når krav på befordring er angivet (Ja eller Nej).";
  }
  return null;
}

/**
 * Which cases a tab shows. Ændringer is a different list (changes, not
 * cases) and is not filtered here.
 *
 * Nærmere afklaring follows the skolebegynder sketch: SX said "Nærmere
 * afklaring" and Samlet vurdering is not filled in yet. Filling it in moves the
 * case to Overblik only ("Alle screenet"). A closed case is done either way.
 *
 * Henviste elever (R22) and Basisundervisning (R7) are complete lists,
 * closed cases included (at the bottom, see sorterfane). Basisundervisning
 * takes the result from SAS or PUF's Samlet vurdering, whichever says it.
 */
export function iFane(row: SkolebegynderRow, fane: Fane): boolean {
  switch (fane) {
    case "overblik":
      return OVERBLIK_STATUSSER.has(row.status_tekst);
    case "naermere-afklaring":
      return (
        row.samlet_resultat === NAERMERE_AFKLARING &&
        !row.puf_screeningsresultat &&
        row.status_tekst !== "Afsluttet"
      );
    case "henviste-elever":
      return row.skoletilbudstype_tekst === henvist;
    case "basisundervisning":
      return row.samlet_resultat === basisundervisning || row.puf_screeningsresultat === basisundervisning;
    case "ikke-screenet":
      return IKKE_SCREENET_STATUSSER.has(row.status_tekst);
    default:
      return false;
  }
}

/**
 * A tab's cases in the order the grid and the export show them (R17): closed
 * cases at the bottom — they need nothing done — and every other case in the
 * order it came in. On Nærmere afklaring the newest screening results go on
 * top, as the sketch asks: results keep arriving from week 2 to week 6. ISO
 * dates sort as text; no date sorts last. The sort is stable, so cases that
 * compare equal keep the API's order.
 */
export function sorterfane<T extends Pick<SkolebegynderRow, "status_tekst" | "screeningsdato">>(
  rows: T[],
  fane: Fane
): T[] {
  const afsluttet = (row: T) => (row.status_tekst === "Afsluttet" ? 1 : 0);
  return [...rows].sort(
    (a, b) =>
      afsluttet(a) - afsluttet(b) ||
      (fane === "naermere-afklaring" ? (b.screeningsdato ?? "").localeCompare(a.screeningsdato ?? "") : 0)
  );
}

/** Parse ?fane=…, falling back to Overblik. */
export function faneFraQuery(value: string | null): Fane {
  return FANER.some((f) => f.id === value) ? (value as Fane) : "overblik";
}

/** Parse ?aar=…; null means "use the coming school year". */
export function aarFraQuery(value: string | null): number | null {
  const aar = Number(value);
  return Number.isInteger(aar) && aar >= 2000 && aar <= 2100 ? aar : null;
}

/**
 * The school start the casework is for: the children starting school next
 * August — this year before August, next year from August on. The same rule
 * as befordringssystemet's skoleaarSlutter and the seed's @skoleaar.
 */
export function kommendeSkoleaar(today: Date = new Date()): number {
  return today.getMonth() >= 7 ? today.getFullYear() + 1 : today.getFullYear();
}

/** skoleaar is the year school starts; shown as the school year, "2027/2028". */
export function skoleaarTekst(aar: number): string {
  return `${aar}/${aar + 1}`;
}


// -----------------------------
// Small display helpers
// -----------------------------

/**
 * SX's samlet_resultat for a child it has not screened. The other values
 * seen in a real export are Alderssvarende dansk, Sprogstøttebehov and
 * Nærmere afklaring. Keep in step with usp_recalculate_skolebegynder_status.
 */
export const EJ_SPROGSCREENET = "Ej sprogscreenet";

/**
 * PUF's assessment after a screening: one of these two, nothing else. Used
 * for a skoleskift's samlet_resultat. Keep in step with PufResultat in the
 * backend schemas.
 */
export const PUF_RESULTATER = ["Alderssvarende dansk", "Sprogstøttebehov"] as const;

/**
 * A skolebegynder's Samlet vurdering: PUF's two, plus Basisundervisning i
 * dansk (R7). Not for skoleskiftere, whose results wait on R10. Keep in step
 * with SkolebegynderPufResultat in the backend schemas.
 */
export const skolebegyndervurderinger = [...PUF_RESULTATER, basisundervisning] as const;

/** True when SX has a real screening result for the case. */
export function erScreenet(row: { samlet_resultat: string | null }): boolean {
  return row.samlet_resultat !== null && row.samlet_resultat !== EJ_SPROGSCREENET;
}

/**
 * The SX results are long Danish compounds ("Sprogstøttebehov",
 * "Alderssvarende") that cannot wrap, so in a narrow grid column they set its
 * width. Soft hyphens let the browser break them ("Sprog-støtte-behov") only
 * when it must; with room they show as one word. For display only — filters
 * and exports keep the plain text.
 */
const DELESTEDER: [RegExp, string][] = [
  [/([Ss])progstøttebehov/g, "$1prog\u00ADstøtte\u00ADbehov"],
  [/Alderssvarende/g, "Alders\u00ADsvarende"],
  [/Basisundervisning/g, "Basis\u00ADunder\u00ADvisning"]
];

export function brydResultat(tekst: string): string {
  return DELESTEDER.reduce((t, [moenster, med]) => t.replace(moenster, med), tekst);
}

/** A percentile as SX writes it: one decimal, decimal comma ("1,2"). */
export function percentil(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return value.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function jaNej(value: boolean | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return value ? "Ja" : "Nej";
}

/** A date or datetime from the API as DD-MM-YYYY. */
export function dato(value: string | null | undefined): string {
  if (!value) return "—";
  const [year, month, day] = value.slice(0, 10).split("-");
  return day && month && year ? `${day}-${month}-${year}` : value;
}

/** A datetime from the API as DD-MM-YYYY HH:MM. */
export function tidspunkt(value: string | null | undefined): string {
  if (!value) return "—";
  return `${dato(value)} ${value.slice(11, 16)}`.trim();
}

/** The API's error message from a failed response, for display. */
export async function fejltekst(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body?.detail === "string") return body.detail;
    if (Array.isArray(body?.detail) && body.detail[0]?.msg) return body.detail[0].msg;
  } catch {
    // Not JSON — fall through.
  }
  return `Fejl ${res.status}`;
}
