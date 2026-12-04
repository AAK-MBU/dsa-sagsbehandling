import { describe, expect, it } from "vitest";

import { afgoerelser, aktuelSkoleTekst, alderTekst, alleSager, daekkerIDag, erAabenPeriode, erAktiv, sagHref, type ElevSag } from "./elevsag";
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


describe("alderTekst", () => {
  const nu = new Date(2026, 11, 4); // 4 December 2026

  it("gives years and months", () => {
    expect(alderTekst("1203214102", nu)).toBe("5 år 8 mdr.");
  });

  it("gives whole years when the months are 0", () => {
    expect(alderTekst("0412204102", nu)).toBe("6 år");
  });

  it("counts a month only once its day has come", () => {
    expect(alderTekst("0512204102", nu)).toBe("5 år 11 mdr.");
  });

  it("puts a two-digit year after this year in the last century", () => {
    expect(alderTekst("0101990000", nu)).toBe("27 år 11 mdr.");
  });

  it("returns null for a CPR it cannot read", () => {
    expect(alderTekst(null, nu)).toBeNull();
    expect(alderTekst("abc", nu)).toBeNull();
    expect(alderTekst("3213204102", nu)).toBeNull();
  });
});


describe("aktuelSkoleTekst", () => {
  it("puts the class after the school", () => {
    expect(aktuelSkoleTekst("Hasle Skole", "3.", "3.A")).toBe("Hasle Skole, 3.A");
  });

  it("falls back to the grade without a class letter", () => {
    expect(aktuelSkoleTekst("Hasle Skole", "3.", null)).toBe("Hasle Skole, 3. klasse");
  });

  it("shows the school alone before school start", () => {
    expect(aktuelSkoleTekst("Hasle Skole", null, null)).toBe("Hasle Skole");
  });

  it("shows the grade alone without a school, and null with nothing", () => {
    expect(aktuelSkoleTekst(null, "7.", null)).toBe("7. klasse");
    expect(aktuelSkoleTekst(null, null, null)).toBeNull();
  });
});
