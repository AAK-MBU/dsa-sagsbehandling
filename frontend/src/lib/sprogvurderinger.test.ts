import { describe, expect, it } from "vitest";

import type { SkolebegynderRow } from "./skolebegynder";
import type { SkoleskifterRow } from "./skoleskifter";
import { allesprogvurderinger, dsascreeninger, DSA_KILDE, type HhVurdering } from "./sprogvurderinger";

const begynder = (over: Partial<SkolebegynderRow>) =>
  ({
    skoleaar: 2026,
    screeningsdato: "2026-01-20",
    samlet_resultat: "Alderssvarende dansk",
    puf_screeningsresultat: null,
    of_percentil: null,
    sf_percentil: null,
    ...over
  }) as SkolebegynderRow;

const skifter = (over: Partial<SkoleskifterRow>) =>
  ({
    skoleskifter_id: 1,
    variant: "Tilflytter",
    modtaget_tidspunkt: "2027-03-01T10:00:00",
    screeningsdato: "2027-03-15",
    samlet_resultat: "Basisundervisning i dansk",
    skolens_sprogvurdering: null,
    dato_svar_skole: null,
    ...over
  }) as SkoleskifterRow;

const hh: HhVurdering[] = [
  { sprogvurdering_id: 1, kilde: "Hjernen og Hjertet", dato: "2023-05-02", materiale: "Sprogvurdering 3 år", resultat: "Fokuseret indsats" },
  { sprogvurdering_id: 2, kilde: "Hjernen og Hjertet", dato: "2025-04-10", materiale: "Sprogvurdering 5 år", resultat: "Generel indsats" }
];

describe("dsascreeninger", () => {
  it("lists screened cases newest first, leaving out the case shown", () => {
    const liste = dsascreeninger([begynder({})], [skifter({ skoleskifter_id: 1 }), skifter({ skoleskifter_id: 2, screeningsdato: "2027-04-01" })], 2);
    expect(liste.map((s) => s.kilde)).toEqual(["Tilflytter, modtaget 2027", "Skolebegynder 2026/2027"]);
  });

  it("prefers PUF's result and shows the percentiles", () => {
    const [s] = dsascreeninger([begynder({ puf_screeningsresultat: "Sprogstøttebehov", of_percentil: 12, sf_percentil: 30 })], []);
    expect(s.resultat).toBe("Sprogstøttebehov");
    expect(s.detalje).toContain("Ordforråd");
  });

  it("skips cases with nothing assessed", () => {
    expect(dsascreeninger([begynder({ screeningsdato: null, samlet_resultat: null })], [skifter({ screeningsdato: null, samlet_resultat: null })])).toEqual([]);
  });
});

describe("allesprogvurderinger", () => {
  it("mixes Hjernen og Hjertet and DSA, newest first", () => {
    const liste = allesprogvurderinger(hh, dsascreeninger([begynder({})], []));
    expect(liste.map((v) => v.dato)).toEqual(["2026-01-20", "2025-04-10", "2023-05-02"]);
    expect(liste[0]).toMatchObject({ kilde: DSA_KILDE, materiale: "Skolebegynder 2026/2027" });
    expect(liste[1]).toMatchObject({ kilde: "Hjernen og Hjertet", materiale: "Sprogvurdering 5 år", resultat: "Generel indsats" });
  });

  it("puts an undated assessment last", () => {
    const liste = allesprogvurderinger(hh, dsascreeninger([], [skifter({ screeningsdato: null, dato_svar_skole: null })]));
    expect(liste.at(-1)?.dato).toBeNull();
  });
});
