import { describe, expect, it } from "vitest";

import {
  aarFraQuery,
  brydResultat,
  dato,
  erScreenet,
  faneFraQuery,
  henvist,
  hvorforIkkeAfsluttet,
  iFane,
  jaNej,
  kommendeSkoleaar,
  percentil,
  skoleaarTekst,
  sorterfane,
  tidspunkt,
  type SkolebegynderRow,
} from "./skolebegynder";

const row = (over: Partial<SkolebegynderRow>) =>
  ({ status_tekst: "Tid booket", samlet_resultat: null, puf_screeningsresultat: null, ...over }) as SkolebegynderRow;

describe("iFane", () => {
  it("Overblik holds every screened child, closed ones included", () => {
    for (const status of ["Screening afviklet", "Skoleplaceret", "Afsluttet"]) {
      expect(iFane(row({ status_tekst: status }), "overblik")).toBe(true);
    }
    expect(iFane(row({ status_tekst: "Tid booket" }), "overblik")).toBe(false);
  });

  it("Ikke screenet holds children on the list, with or without a booking", () => {
    expect(iFane(row({ status_tekst: "Potentiel skolestarter" }), "ikke-screenet")).toBe(true);
    expect(iFane(row({ status_tekst: "Tid booket" }), "ikke-screenet")).toBe(true);
    expect(iFane(row({ status_tekst: "Screening afviklet" }), "ikke-screenet")).toBe(false);
  });

  it("Nærmere afklaring holds open cases SX could not decide that PUF has not assessed yet", () => {
    const afklaring = { status_tekst: "Screening afviklet", samlet_resultat: "Nærmere afklaring" };
    expect(iFane(row(afklaring), "naermere-afklaring")).toBe(true);
    expect(iFane(row({ ...afklaring, puf_screeningsresultat: "Sprogstøttebehov" }), "naermere-afklaring")).toBe(false);
    expect(iFane(row({ ...afklaring, status_tekst: "Afsluttet" }), "naermere-afklaring")).toBe(false);
    expect(iFane(row({ status_tekst: "Screening afviklet", samlet_resultat: "Alderssvarende dansk" }), "naermere-afklaring")).toBe(false);
  });

  it("Henviste elever holds every referred child, closed ones included", () => {
    const henvist = { skoletilbudstype_tekst: "Henvist til anden skole end distriktsskolen" };
    expect(iFane(row({ ...henvist, status_tekst: "Skoleplaceret" }), "henviste-elever")).toBe(true);
    expect(iFane(row({ ...henvist, status_tekst: "Afsluttet" }), "henviste-elever")).toBe(true);
    expect(iFane(row({ status_tekst: "Skoleplaceret", skoletilbudstype_tekst: "Optaget på distriktsskolen" }), "henviste-elever")).toBe(false);
    expect(iFane(row({ status_tekst: "Screening afviklet" }), "henviste-elever")).toBe(false);
  });

  it("Basisundervisning takes the result from SAS or from PUF, closed ones included", () => {
    const basis = "Basisundervisning i dansk";
    expect(iFane(row({ status_tekst: "Screening afviklet", samlet_resultat: basis }), "basisundervisning")).toBe(true);
    expect(iFane(row({ status_tekst: "Screening afviklet", samlet_resultat: "Nærmere afklaring", puf_screeningsresultat: basis }), "basisundervisning")).toBe(true);
    expect(iFane(row({ status_tekst: "Afsluttet", samlet_resultat: basis }), "basisundervisning")).toBe(true);
    expect(iFane(row({ status_tekst: "Screening afviklet", samlet_resultat: "Sprogstøttebehov" }), "basisundervisning")).toBe(false);
  });

  it("Ændringer is not a case list", () => {
    expect(iFane(row({ status_tekst: "Afsluttet" }), "aendringer")).toBe(false);
  });
});

describe("sorterfane", () => {
  const sag = (navn: string, status_tekst: string, screeningsdato: string | null = null) =>
    ({ navn, status_tekst, screeningsdato }) as unknown as SkolebegynderRow;
  const navne = (rows: SkolebegynderRow[]) => rows.map((r) => r.navn);

  it("puts closed cases last and otherwise keeps the order", () => {
    const rows = [
      sag("A", "Afsluttet"),
      sag("B", "Screening afviklet"),
      sag("C", "Afsluttet"),
      sag("D", "Skoleplaceret"),
    ];
    expect(navne(sorterfane(rows, "overblik"))).toEqual(["B", "D", "A", "C"]);
  });

  it("does not change the list it is given", () => {
    const rows = [sag("A", "Afsluttet"), sag("B", "Screening afviklet")];
    sorterfane(rows, "overblik");
    expect(navne(rows)).toEqual(["A", "B"]);
  });

  it("puts the newest screening first on Nærmere afklaring, undated last", () => {
    const rows = [
      sag("A", "Screening afviklet", "2027-01-10"),
      sag("B", "Screening afviklet", null),
      sag("C", "Screening afviklet", "2027-02-03"),
    ];
    expect(navne(sorterfane(rows, "naermere-afklaring"))).toEqual(["C", "A", "B"]);
  });

  it("sorts by date on Nærmere afklaring only", () => {
    const rows = [sag("A", "Screening afviklet", "2027-01-10"), sag("B", "Screening afviklet", "2027-02-03")];
    expect(navne(sorterfane(rows, "overblik"))).toEqual(["A", "B"]);
  });
});

describe("query parsing", () => {
  it("falls back to Overblik for an unknown tab", () => {
    expect(faneFraQuery("ikke-screenet")).toBe("ikke-screenet");
    expect(faneFraQuery("henviste-elever")).toBe("henviste-elever");
    expect(faneFraQuery("basisundervisning")).toBe("basisundervisning");
    expect(faneFraQuery("noget")).toBe("overblik");
    expect(faneFraQuery(null)).toBe("overblik");
  });

  it("accepts only a plausible whole year", () => {
    expect(aarFraQuery("2027")).toBe(2027);
    expect(aarFraQuery("27")).toBeNull();
    expect(aarFraQuery("2027.5")).toBeNull();
    expect(aarFraQuery("abc")).toBeNull();
    expect(aarFraQuery(null)).toBeNull();
  });
});

describe("school year", () => {
  it("is this year's August before August, next year's from August on", () => {
    expect(kommendeSkoleaar(new Date(2026, 6, 31))).toBe(2026); // 31 July
    expect(kommendeSkoleaar(new Date(2026, 7, 1))).toBe(2027); // 1 August
  });

  it("is shown as a school year", () => {
    expect(skoleaarTekst(2027)).toBe("2027/2028");
  });
});

describe("display helpers", () => {
  it("erScreenet: a real SX result, not missing and not Ej sprogscreenet", () => {
    expect(erScreenet({ samlet_resultat: "Alderssvarende dansk" })).toBe(true);
    expect(erScreenet({ samlet_resultat: "Ej sprogscreenet" })).toBe(false);
    expect(erScreenet({ samlet_resultat: null })).toBe(false);
  });

  it("brydResultat adds soft hyphens without changing the visible text", () => {
    const brudt = brydResultat("Sprogstøttebehov");
    expect(brudt).toContain("­");
    expect(brudt.replaceAll("­", "")).toBe("Sprogstøttebehov");
    expect(brydResultat("Alderssvarende dansk").replaceAll("­", "")).toBe("Alderssvarende dansk");
    const basis = brydResultat("Basisundervisning i dansk");
    expect(basis).toContain("­");
    expect(basis.replaceAll("­", "")).toBe("Basisundervisning i dansk");
  });

  it("percentil: one decimal with a decimal comma", () => {
    expect(percentil(1.23)).toBe("1,2");
    expect(percentil(15)).toBe("15,0");
    expect(percentil(null)).toBe("—");
  });

  it("jaNej", () => {
    expect(jaNej(true)).toBe("Ja");
    expect(jaNej(false)).toBe("Nej");
    expect(jaNej(null)).toBe("—");
  });

  it("dato and tidspunkt", () => {
    expect(dato("2026-10-02")).toBe("02-10-2026");
    expect(dato("2026-10-02T13:45:00")).toBe("02-10-2026");
    expect(dato(null)).toBe("—");
    expect(tidspunkt("2026-10-02T13:45:00")).toBe("02-10-2026 13:45");
    expect(tidspunkt(null)).toBe("—");
  });
});

describe("hvorforIkkeAfsluttet", () => {
  const sag = (over: Partial<SkolebegynderRow>) =>
    ({ status_tekst: "Skoleplaceret", genaabnet: false, skoletilbudstype_tekst: "Optaget på distriktsskolen", krav_paa_befordring: null, ...over }) as SkolebegynderRow;

  it("explains a reopened case", () => {
    expect(hvorforIkkeAfsluttet(sag({ genaabnet: true }))).toMatch(/genåbnet/);
  });

  it("explains a henvist case waiting for befordring", () => {
    expect(hvorforIkkeAfsluttet(sag({ skoletilbudstype_tekst: henvist }))).toMatch(/krav på befordring/);
  });

  it("says nothing once befordring is decided", () => {
    expect(hvorforIkkeAfsluttet(sag({ skoletilbudstype_tekst: henvist, krav_paa_befordring: false }))).toBeNull();
  });

  it("says nothing about a closed case", () => {
    expect(hvorforIkkeAfsluttet(sag({ status_tekst: "Afsluttet", genaabnet: true }))).toBeNull();
  });

  it("says nothing about a case without an offer", () => {
    expect(hvorforIkkeAfsluttet(sag({ status_tekst: "Screening afviklet", skoletilbudstype_tekst: null }))).toBeNull();
  });
});
