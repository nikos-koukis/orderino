import { describe, expect, it } from "vitest";
import {
  addDays,
  formatDeadline,
  formatFullDate,
  formatLongDate,
  formatTimestamp,
  getDeliveryDate,
  getToday,
  getTomorrow,
  isIsoDate,
  isPastCutoff,
  readIsoDate,
} from "@/lib/delivery-date";

const CUTOFF = "23:00";

describe("getDeliveryDate", () => {
  // Athens is UTC+2 in winter and UTC+3 in summer
  it.each([
    ["one minute before the cutoff", "2026-12-29T20:59:00Z", "2026-12-30"],
    ["exactly at the cutoff", "2026-12-29T21:00:00Z", "2026-12-31"],
    ["after the cutoff", "2026-12-29T21:30:00Z", "2026-12-31"],
    ["just after midnight, when the day itself has moved on", "2026-12-29T22:05:00Z", "2026-12-31"],
    ["across the end of the year", "2026-12-31T12:00:00Z", "2027-01-01"],
    ["before the cutoff in summer time", "2026-07-10T19:59:00Z", "2026-07-11"],
    ["after the cutoff in summer time", "2026-07-10T20:00:00Z", "2026-07-12"],
    ["the evening before the clocks go forward", "2026-03-28T20:59:00Z", "2026-03-29"],
    ["the evening the clocks went forward", "2026-03-29T19:59:00Z", "2026-03-30"],
  ])("%s", (_case, now, expected) => {
    expect(getDeliveryDate(new Date(now), CUTOFF)).toBe(expected);
  });

  it("uses the Greek day even when the UTC day is still the previous one", () => {
    const now = new Date("2026-12-29T22:30:00Z");
    expect(getToday(now)).toBe("2026-12-30");
    expect(getTomorrow(now)).toBe("2026-12-31");
  });

  it("respects an early cutoff", () => {
    expect(isPastCutoff(new Date("2026-12-29T07:00:00Z"), "09:30")).toBe(false);
    expect(isPastCutoff(new Date("2026-12-29T07:30:00Z"), "09:30")).toBe(true);
  });
});

describe("isIsoDate", () => {
  it.each(["2026-12-29", "2028-02-29"])("accepts %s", (value) => expect(isIsoDate(value)).toBe(true));
  it.each(["2026-02-30", "2027-02-29", "2026-13-01", "29/12/2026", "2026-1-1", "0000-01-01", "", "2026-12-29'; --"])(
    "rejects %s",
    (value) => expect(isIsoDate(value)).toBe(false),
  );
});

describe("readIsoDate", () => {
  it("returns a real day", () => expect(readIsoDate("2026-12-29")).toBe("2026-12-29"));
  it.each([undefined, "", "2026-02-30", ["2026-12-29", "2026-12-30"]])("ignores %j", (value) =>
    expect(readIsoDate(value)).toBeNull());
});

describe("formatting", () => {
  it("adds days across a leap day", () => expect(addDays("2028-02-28", 2)).toBe("2028-03-01"));
  it("writes the long date in Greek", () => expect(formatLongDate("2026-12-31")).toBe("Πέμπτη 31 Δεκεμβρίου"));
  it("adds the year for the history", () => expect(formatFullDate("2026-12-31")).toBe("Πέμπτη 31 Δεκεμβρίου 2026"));
  it("writes timestamps in Greek local time", () =>
    expect(formatTimestamp(new Date("2026-12-29T20:14:00Z"))).toContain("29/12, 22:14"));
  it("puts the deadline on the evening before the delivery", () =>
    expect(formatDeadline("2026-12-31", CUTOFF)).toContain("30/12, 23:00"));
});
