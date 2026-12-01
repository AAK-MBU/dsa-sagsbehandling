import { describe, expect, it } from "vitest";

import { afgoerelser, alleSager, daekkerIDag, erAabenPeriode, erAktiv, sagHref, type ElevSag } from "./elevsag";
import type { SkolebegynderRow } from "./skolebegynder";
import type { SkoleskifterRow } from "./skoleskifter";

// Only the fields elevsag reads; the rows carry many more.
const skolebegynder = (over: Partial<SkolebegynderRow>) =>
  ({
    skolebegynder_id: 1,
    skoleaar: 2027,
    status_tekst: "Tid booket",
    modtaget_tidspunkt: "2026-01-10T09:00:00",
    afsluttet_dato: null,
    puf_screeningsresultat: null,
    samlet_resultat: null,
    skoletilbud_matrikel: null,
    skoletilbudstype_tekst: null,
    ...over,
  }) as SkolebegynderRow;

const skoleskifter = (over: Partial<SkoleskifterRow>) =>
  ({
    skoleskifter_id: 7,
    variant: "Tilflytter",
    skoleaar: 2026,
    status_tekst: "Ny",
    modtaget_tidspunkt: "2026-05-01T09:00:00",
    afsluttet_dato: null,
    samlet_resultat: null,
    skoletilbud_matrikel: null,
    skoletilbudstype_tekst: null,
    ...over,
  }) as SkoleskifterRow;

describe("alleSager", () => {
  it("merges both areas, newest received first", () => {
    const sager = alleSager([skolebegynder({})], [skoleskifter({})]);
    expect(sager.map((s) => s.omraade)).toEqual(["skoleskifter", "skolebegynder"]);
    expect(sager[0].type).toBe("Tilflytter");
    expect(sager[1].type).toBe("Skolebegynder");
  });

  it("prefers PUF's result over SX's for a skolebegynder", () => {
    const [sag] = alleSager([skolebegynder({ samlet_resultat: "Nærmere afklaring", puf_screeningsresultat: "Sprogstøttebehov" })], []);
    expect(sag.resultat).toBe("Sprogstøttebehov");
  });

  it("joins campus and kind into the school offer, or null when there is none", () => {
    const [med] = alleSager([skolebegynder({ skoletilbud_matrikel: "Hasle Skole", skoletilbudstype_tekst: "Distrikt" })], []);
    expect(med.skoletilbud).toBe("Hasle Skole · Distrikt");
    const [uden] = alleSager([skolebegynder({})], []);
    expect(uden.skoletilbud).toBeNull();
  });
});

describe("afgoerelser", () => {
  const sag = (over: Partial<ElevSag>): ElevSag => ({
    omraade: "skolebegynder",
    id: 1,
    type: "Skolebegynder",
    skoleaar: 2027,
    status_tekst: "Afsluttet",
    modtaget_tidspunkt: "2026-01-01",
    afsluttet_dato: null,
    resultat: null,
    skoletilbud: null,
    ...over,
  });

  it("keeps only closed cases, most recently closed first", () => {
    const liste = afgoerelser([
      sag({ id: 1, afsluttet_dato: "2026-03-01" }),
      sag({ id: 2, status_tekst: "Ny" }),
      sag({ id: 3, afsluttet_dato: "2026-06-01" }),
    ]);
    expect(liste.map((s) => s.id)).toEqual([3, 1]);
  });

  it("sorts a closed case without a date by when it was received", () => {
    const liste = afgoerelser([
      sag({ id: 1, afsluttet_dato: "2026-03-01" }),
      sag({ id: 2, modtaget_tidspunkt: "2026-05-01" }),
    ]);
    expect(liste.map((s) => s.id)).toEqual([2, 1]);
  });
});

describe("erAktiv and sagHref", () => {
  it("an open case lives on the Aktiv sag tab, a closed one on its afgørelse", () => {
    expect(erAktiv({ status_tekst: "Skoleplaceret" })).toBe(true);
    expect(erAktiv({ status_tekst: "Afsluttet" })).toBe(false);
    expect(sagHref("0101201234", "skolebegynder", 5, "Skoleplaceret")).toBe("/elev/0101201234");
    expect(sagHref("0101201234", "skoleskifter", 5, "Afsluttet")).toBe("/elev/0101201234/afgoerelser/skoleskifter/5");
  });
});

describe("periods", () => {
  it("reads NULL and 9999-12-31 as still running", () => {
    expect(erAabenPeriode(null)).toBe(true);
    expect(erAabenPeriode("9999-12-31")).toBe(true);
    expect(erAabenPeriode("2026-07-31")).toBe(false);
  });

  it("daekkerIDag includes both the first and the last day", () => {
    expect(daekkerIDag("2026-01-01", "2026-06-30", "2026-01-01")).toBe(true);
    expect(daekkerIDag("2026-01-01", "2026-06-30", "2026-06-30")).toBe(true);
    expect(daekkerIDag("2026-01-01", "2026-06-30", "2026-07-01")).toBe(false);
    expect(daekkerIDag("2026-01-01", null, "2030-01-01")).toBe(true);
    expect(daekkerIDag("2026-01-02T00:00:00", null, "2026-01-01")).toBe(false);
  });
});
