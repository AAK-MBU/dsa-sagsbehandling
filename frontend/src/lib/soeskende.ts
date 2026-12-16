import { langDato } from "$lib/dates";

/**
 * A sibling, as GET /citizen/stamdata/{cpr}/soeskende sends it (R33): one
 * source, borgerdata via SAS (view_Soeskende). The sibling need not be a
 * child in DSA (har_elev).
 */
export type Soeskende = {
  cpr: string;
  adresseringsnavn: string | null;
  navne_adresse_beskyttelse: boolean | null;
  /** "Fælles forælder", "Samme adresse", or both, comma-separated. */
  grundlag: string | null;
  har_elev: boolean;
  /** Now. */
  skolekode: number | null;
  skole_navn: string | null;
  elevklassetrin: string | null;
  klassebetegnelse: string | null;
  /** First day of the unbroken stay at skole_navn (R6's søskendegaranti). */
  skole_startdato: string | null;
  /**
   * Later: from borgerdata, or for a sibling who is to start in 0. klasse,
   * from their skolebegynder case (kommende_kilde "Skoletilbud" or
   * "Skoleønske").
   */
  kommende_skolekode: number | null;
  kommende_skole_navn: string | null;
  kommende_klassetrin: string | null;
  kommende_klassebetegnelse: string | null;
  kommende_startdato: string | null;
  kommende_kilde: string | null;
  /** R6, not sent by the backend yet. */
  soeskendegaranti?: boolean | null;
  sager: { omraade: string; beskrivelse: string; status_tekst: string; skoletilbud: string | null; dato: string }[];
};

/** "7.A", else "7. klasse", else "". */
export function klasseTekst(betegnelse: string | null, trin: string | null): string {
  if (betegnelse) return betegnelse;
  if (trin) return `${trin} klasse`;
  return "";
}

export type SoeskendeLinje = {
  cpr: string;
  /** "Jens Madsen, 7.A" or "Sara Madsen, 0. klasse fra 1. august 2027". */
  tekst: string;
  beskyttet: boolean;
  /** Which of the child's wished schools it is, when there are several. */
  oenske: number | null;
};

/**
 * The siblings who go to, or will go to, one of the given schools — for
 * "Søskende på skolen" on a case (R33). skolekoder are the child's wished
 * schools in order; null entries are skipped. A sibling at the school now is
 * shown with their class, and if the source has them moving on, with when
 * and where to. A sibling who is only coming is shown with the class and the
 * date they start.
 */
export function soeskendePaaSkole(soeskende: Soeskende[], skolekoder: (number | null)[]): SoeskendeLinje[] {
  const koder = skolekoder.filter((k): k is number => k !== null);
  const flere = koder.length > 1;
  const linjer: SoeskendeLinje[] = [];

  for (const s of soeskende) {
    const nuIdx = s.skolekode !== null ? koder.indexOf(s.skolekode) : -1;
    const senereIdx = s.kommende_skolekode !== null ? koder.indexOf(s.kommende_skolekode) : -1;
    if (nuIdx < 0 && senereIdx < 0) continue;

    const navn = s.adresseringsnavn ?? "Ukendt navn";
    const fra = langDato(s.kommende_startdato);
    const kommendeKlasse = klasseTekst(s.kommende_klassebetegnelse, s.kommende_klassetrin);
    let tekst: string;
    let idx: number;

    if (nuIdx >= 0) {
      idx = nuIdx;
      const klasse = klasseTekst(s.klassebetegnelse, s.elevklassetrin);
      tekst = klasse ? `${navn}, ${klasse}` : navn;
      if (s.kommende_skolekode !== null && s.kommende_skolekode !== s.skolekode) {
        tekst += ` · skifter${s.kommende_skole_navn ? ` til ${s.kommende_skole_navn}` : " skole"}${fra ? ` ${fra}` : ""}`;
      }
    } else {
      idx = senereIdx;
      tekst = `${navn}, ${kommendeKlasse || "starter"}${fra ? ` fra ${fra}` : ""}`;
      if (s.kommende_kilde === "Skoleønske") tekst += " (skoleønske)";
    }

    linjer.push({ cpr: s.cpr, tekst, beskyttet: !!s.navne_adresse_beskyttelse, oenske: flere ? idx + 1 : null });
  }
  return linjer;
}
