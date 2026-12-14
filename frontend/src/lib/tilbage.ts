/**
 * "Tilbage til oversigten" on the student page (R29).
 *
 * When a caseworker opens a child from an overview, the overview's table
 * notes where it was: its address (tab and year are in ?fane= and ?aar=),
 * the page of the table, and how far the window and the table's own scroll
 * box were scrolled. The filters are already remembered per tab
 * (tablefilters.ts). The note is kept for the tab's session only
 * (sessionStorage), and only for the child it was opened from: a child
 * reached any other way (the search, a link) gets the overview of their
 * active case's area instead (Q91).
 *
 * Clicking the link marks the note to be restored; the table restores it
 * once, when the overview has loaded. As in tablefilters.ts, storage may be
 * missing or refuse and what is stored may be stale, so nothing here throws.
 */

import type { Omraade } from "$lib/elevsag";

export type Plads = {
  /** The child the overview was left for. */
  cpr: string;
  /** The overview's address, path and query: "/skolebegynder?fane=henviste&aar=2027". */
  href: string;
  /** The table that was left (its storagekey), so only that one restores. */
  tabel: string;
  side: number;
  sidestoerrelse: number;
  vinduey: number;
  boksy: number;
  boksx: number;
  /** Set by the link: restore once the overview has loaded. */
  gendan?: boolean;
};

export const noegle = "dsa.tilbage.v1";

/** The overview of each area: where the link leads without a note. */
export const oversigter: Record<Omraade, string> = {
  skolebegynder: "/skolebegynder",
  skoleskifter: "/skoleskiftere",
};

export function eroversigt(pathname: string): boolean {
  return Object.values(oversigter).includes(pathname);
}

function talfelt(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

/** A stored note, or null when it is missing or not one this code wrote. */
export function fragemt(v: unknown): Plads | null {
  if (!v || typeof v !== "object") return null;
  const p = v as Record<string, unknown>;
  if (typeof p.cpr !== "string" || typeof p.tabel !== "string") return null;
  // Only an overview's own address, never somewhere else on (or off) the site.
  if (typeof p.href !== "string" || !eroversigt(p.href.split("?")[0])) return null;
  if (![p.side, p.sidestoerrelse, p.vinduey, p.boksy, p.boksx].every(talfelt)) return null;
  return {
    cpr: p.cpr,
    href: p.href,
    tabel: p.tabel,
    side: Math.max(1, Math.floor(p.side as number)),
    sidestoerrelse: p.sidestoerrelse as number,
    vinduey: p.vinduey as number,
    boksy: p.boksy as number,
    boksx: p.boksx as number,
    gendan: p.gendan === true,
  };
}

export function laesplads(): Plads | null {
  try {
    return fragemt(JSON.parse(sessionStorage.getItem(noegle) ?? "null"));
  } catch {
    return null;
  }
}

export function gemplads(plads: Plads): void {
  try {
    sessionStorage.setItem(noegle, JSON.stringify(plads));
  } catch {
    // Storage unavailable: the link falls back to the area's overview.
  }
}

/**
 * Where the link on a child's page leads, and what it says. The note when it
 * is for this child; otherwise the overview of the area of the child's
 * active case, or of the newest case when none is open. Null when the child
 * has no case: there is no overview to go back to.
 */
export function tilbagelink(
  plads: Plads | null,
  cpr: string,
  omraade: Omraade | null
): { href: string; fraoversigt: boolean } | null {
  if (plads && plads.cpr === cpr) return { href: plads.href, fraoversigt: true };
  if (omraade) return { href: oversigter[omraade], fraoversigt: false };
  return null;
}

/** Called by the link: the overview restores the note when it has loaded. */
export function markergendan(): void {
  const plads = laesplads();
  if (plads) gemplads({ ...plads, gendan: true });
}

/**
 * The note for a table that is loading, if it should restore. Taking it
 * clears the mark, so a later visit to the overview starts as usual.
 */
export function tagplads(tabel: string, href: string): Plads | null {
  const plads = laesplads();
  if (!plads || !plads.gendan || plads.tabel !== tabel || plads.href !== href) return null;
  gemplads({ ...plads, gendan: false });
  return plads;
}
