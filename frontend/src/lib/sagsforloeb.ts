/**
 * The filter above Sagsforløb (R25): everything, only events, or only comments.
 *
 * Sagsforløb is the only place for free text once the Bemærkning fields go
 * (R12, R14), so a caseworker needs to see the comments on their own, or the
 * events without them. The choice is remembered in the browser, one value for
 * all areas, like the table filters (tablefilters.ts): storage may be missing
 * or refuse, and what is stored may be stale, so reading never throws and
 * falls back to "alt".
 */

export type SagsforloebValg = "alt" | "haendelser" | "kommentarer";

export const valgmuligheder: { vaerdi: SagsforloebValg; tekst: string }[] = [
  { vaerdi: "alt", tekst: "Alt" },
  { vaerdi: "haendelser", tekst: "Uden kommentarer" },
  { vaerdi: "kommentarer", tekst: "Kun kommentarer" },
];

export const noegle = "dsa.sagsforloeb.v1";

type Aktivitet = { type_kode?: string | null; aktivitetstype?: string | null };

/** A comment a person wrote, as opposed to an event the system logged. */
export function erkommentar(aktivitet: Aktivitet): boolean {
  // aktivitetstype is the fallback for rows without type_kode, as the delete
  // button in SkolebegynderSag.svelte already does.
  return aktivitet.type_kode === "kommentar" || aktivitet.aktivitetstype === "Kommentar";
}

export function filtrersagsforloeb<A extends Aktivitet>(liste: A[], valg: SagsforloebValg): A[] {
  if (valg === "haendelser") return liste.filter((a) => !erkommentar(a));
  if (valg === "kommentarer") return liste.filter(erkommentar);
  return liste;
}

/** What the list says when the filter leaves nothing to show. */
export function tomtekst(valg: SagsforloebValg): string {
  if (valg === "kommentarer") return "Ingen kommentarer endnu.";
  return "Ingen hændelser endnu.";
}

function ergyldigt(vaerdi: unknown): vaerdi is SagsforloebValg {
  return valgmuligheder.some((v) => v.vaerdi === vaerdi);
}

export function laesvalg(): SagsforloebValg {
  try {
    const gemt = localStorage.getItem(noegle);
    return ergyldigt(gemt) ? gemt : "alt";
  } catch {
    return "alt";
  }
}

export function gemvalg(valg: SagsforloebValg): void {
  try {
    if (valg === "alt") localStorage.removeItem(noegle);
    else localStorage.setItem(noegle, valg);
  } catch {
    // Storage unavailable: the choice simply is not remembered.
  }
}
