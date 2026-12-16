import { describe, expect, it } from "vitest";

import { klasseTekst, soeskendePaaSkole, type Soeskende } from "./soeskende";

const s = (over: Partial<Soeskende>): Soeskende => ({
  cpr: "0101101234",
  adresseringsnavn: "Jens Madsen",
  navne_adresse_beskyttelse: false,
  grundlag: "Fælles forælder",
  har_elev: false,
  skolekode: null,
  skole_navn: null,
  elevklassetrin: null,
  klassebetegnelse: null,
  skole_startdato: null,
  kommende_skolekode: null,
  kommende_skole_navn: null,
  kommende_klassetrin: null,
  kommende_klassebetegnelse: null,
  kommende_startdato: null,
  kommende_kilde: null,
  sager: [],
  ...over
});

describe("klasseTekst", () => {
  it("prefers the class, then the grade", () => {
    expect(klasseTekst("7.A", "7.")).toBe("7.A");
    expect(klasseTekst(null, "7.")).toBe("7. klasse");
    expect(klasseTekst(null, null)).toBe("");
  });
});

describe("soeskendePaaSkole", () => {
  it("shows a sibling at the school now with their class", () => {
    const linjer = soeskendePaaSkole([s({ skolekode: 751023, klassebetegnelse: "7.A", elevklassetrin: "7." })], [751023]);
    expect(linjer).toEqual([{ cpr: "0101101234", tekst: "Jens Madsen, 7.A", beskyttet: false, oenske: null }]);
  });

  it("leaves out siblings at other schools", () => {
    expect(soeskendePaaSkole([s({ skolekode: 751044 })], [751023])).toEqual([]);
    expect(soeskendePaaSkole([s({ skolekode: 751044 })], [null])).toEqual([]);
  });

  it("shows a sibling who will start at the school, with when", () => {
    const linjer = soeskendePaaSkole(
      [s({ adresseringsnavn: "Sara Madsen", kommende_skolekode: 751023, kommende_klassetrin: "0.", kommende_startdato: "2027-08-01", kommende_kilde: "Skoletilbud" })],
      [751023]
    );
    expect(linjer[0].tekst).toBe("Sara Madsen, 0. klasse fra 1. august 2027");
  });

  it("says when a coming school is only the sibling's wish", () => {
    const linjer = soeskendePaaSkole(
      [s({ kommende_skolekode: 751023, kommende_klassetrin: "0.", kommende_startdato: "2027-08-01", kommende_kilde: "Skoleønske" })],
      [751023]
    );
    expect(linjer[0].tekst).toBe("Jens Madsen, 0. klasse fra 1. august 2027 (skoleønske)");
  });

  it("says when a sibling at the school now moves on", () => {
    const linjer = soeskendePaaSkole(
      [s({ skolekode: 751023, klassebetegnelse: "6.B", kommende_skolekode: 751044, kommende_skole_navn: "Søndervangskolen", kommende_startdato: "2027-08-01" })],
      [751023]
    );
    expect(linjer[0].tekst).toBe("Jens Madsen, 6.B · skifter til Søndervangskolen 1. august 2027");
  });

  it("marks which wish the school is when there are two, and protection", () => {
    const linjer = soeskendePaaSkole([s({ skolekode: 751044, navne_adresse_beskyttelse: true })], [751023, 751044]);
    expect(linjer[0]).toMatchObject({ oenske: 2, beskyttet: true, tekst: "Jens Madsen" });
  });
});
