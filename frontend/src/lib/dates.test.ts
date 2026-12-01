import { afterEach, describe, expect, it, vi } from "vitest";

import {
  datoDel,
  firstInvalidDate,
  firstOutOfRangeDate,
  iDagISO,
  isDateOutOfRange,
  isValidDate,
  langDato,
  MAX_DATE,
  MIN_DATE,
} from "./dates";

describe("isValidDate", () => {
  it("accepts a real calendar date with a four-digit year", () => {
    expect(isValidDate("2026-10-02")).toBe(true);
    expect(isValidDate("2028-02-29")).toBe(true); // leap year
  });

  it("treats an empty value as not provided", () => {
    expect(isValidDate(null)).toBe(true);
    expect(isValidDate(undefined)).toBe(true);
    expect(isValidDate("")).toBe(true);
  });

  it("rejects impossible dates and odd shapes", () => {
    expect(isValidDate("2026-02-30")).toBe(false);
    expect(isValidDate("2027-02-29")).toBe(false); // not a leap year
    expect(isValidDate("202365-01-01")).toBe(false);
    expect(isValidDate("02-10-2026")).toBe(false);
    expect(isValidDate(20261002)).toBe(false);
  });
});

describe("firstInvalidDate", () => {
  it("returns the first bad date among the date keys only", () => {
    const payload = { navn: "not a date", fra: "2026-01-01", til: "2026-13-01", slut: "2026-02-30" };
    expect(firstInvalidDate(payload, ["fra", "til", "slut"])).toEqual(["til", "2026-13-01"]);
  });

  it("returns null when every provided date is valid or empty", () => {
    expect(firstInvalidDate({ fra: "2026-01-01", til: "" }, ["fra", "til"])).toBeNull();
  });
});

describe("date range", () => {
  it("lets MIN_DATE and MAX_DATE themselves through", () => {
    expect(isDateOutOfRange(MIN_DATE)).toBe(false);
    expect(isDateOutOfRange(MAX_DATE)).toBe(false);
  });

  it("flags dates far outside the window", () => {
    expect(isDateOutOfRange("1900-01-01")).toBe(true);
    expect(isDateOutOfRange("2999-01-01")).toBe(true);
    expect(isDateOutOfRange(null)).toBe(false);
  });

  it("firstOutOfRangeDate finds the first out-of-range key", () => {
    expect(firstOutOfRangeDate({ a: MIN_DATE, b: "1900-01-01" }, ["a", "b"])).toEqual(["b", "1900-01-01"]);
    expect(firstOutOfRangeDate({ a: MIN_DATE }, ["a"])).toBeNull();
  });
});

describe("iDagISO", () => {
  afterEach(() => vi.useRealTimers());

  it("gives the local date, padded", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 5, 0, 30)); // 5 March, 00:30 local time
    expect(iDagISO()).toBe("2026-03-05");
  });
});

describe("datoDel", () => {
  it("keeps the date part of a date or datetime", () => {
    expect(datoDel("2026-10-02")).toBe("2026-10-02");
    expect(datoDel("2026-10-02T13:45:00")).toBe("2026-10-02");
    expect(datoDel(null)).toBe("");
  });
});

describe("langDato", () => {
  it("writes the date out in Danish", () => {
    expect(langDato("2023-08-01")).toBe("1. august 2023");
    expect(langDato("2025-12-24T10:00:00")).toBe("24. december 2025");
  });

  it("gives an empty string for anything that is not a date", () => {
    expect(langDato(null)).toBe("");
    expect(langDato("")).toBe("");
    expect(langDato("2023-13-01")).toBe("");
  });
});
