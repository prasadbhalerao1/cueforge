/**
 * @file Unit tests for the deterministic brief parser and AI-merge helper.
 * Owns: coverage of keywords, numbers, dates, times, midnight clamping and fallback merging.
 * Does not: call the API or Gemini (server tests do).
 * Why: src/domain requires 100% line coverage.
 */
import { describe, expect, it } from "vitest";
import { mergeExtractedEvent, parseBriefFallback } from "./parse-brief.js";

const TODAY = "2026-12-09";

describe("parseBriefFallback", () => {
  it("extracts fest details with lakh/k budgets, weeks, pm times and outdoor venues", () => {
    const out = parseBriefFallback(
      "College tech fest hackathon on the lawn in 3 weeks, 300 guests, 50k budget, 5 volunteers, 4pm for 8h. Opening keynote and music.",
      TODAY,
    );
    expect(out).toMatchObject({
      eventType: "fest",
      date: "2026-12-30",
      budget: 50_000,
      guests: 300,
      startTime: "16:00",
      durationHours: 8,
      venue: "outdoor",
      teamSize: 5,
    });
    expect(out.notes).toContain("Opening keynote");
  });

  it("handles workshops, rupees prefix, explicit dates, 24h times and evening defaults", () => {
    const workshop = parseBriefFallback(
      "Git workshop on 2027-01-15 at 14:30 for 4 hours, Rs 15,000, 40 participants, 3 organisers",
      TODAY,
    );
    expect(workshop).toMatchObject({
      eventType: "workshop",
      date: "2027-01-15",
      budget: 15_000,
      guests: 40,
      startTime: "14:30",
      durationHours: 4,
      venue: "indoor",
      teamSize: 3,
    });

    const birthday = parseBriefFallback(
      "Birthday party tomorrow evening, 1.5 lakh, 12am check, in 5 days",
      TODAY,
    );
    expect(birthday.eventType).toBe("birthday");
    expect(birthday.date).toBe("2026-12-10");
    expect(birthday.budget).toBe(150_000);
    expect(birthday.startTime).toBe("00:00");
  });

  it("handles next week, in N days, 12pm and sensible defaults", () => {
    const nextWeek = parseBriefFallback("Alumni meetup next week at 12pm", TODAY);
    expect(nextWeek).toMatchObject({
      eventType: "other",
      date: "2026-12-16",
      startTime: "12:00",
      budget: 15_000,
      guests: 40,
    });

    const inDays = parseBriefFallback("Evening mixer in 5 days", TODAY);
    expect(inDays.date).toBe("2026-12-14");
    expect(inDays.startTime).toBe("17:00");

    const morning = parseBriefFallback("Morning seminar at 9:30 am for 3h", TODAY);
    expect(morning.startTime).toBe("09:30");
    expect(morning.eventType).toBe("workshop");
  });
});

describe("mergeExtractedEvent", () => {
  it("merges AI daysFromToday and preserves valid bounds or falls back on invalid data", () => {
    const merged = mergeExtractedEvent(
      { eventType: "workshop", daysFromToday: 10, startTime: "21:00", durationHours: 8 },
      "Evening workshop",
      TODAY,
    );
    expect(merged.date).toBe("2026-12-19");
    expect(merged.durationHours).toBe(3);

    const byDate = mergeExtractedEvent({ date: "2027-02-01", notes: "  " }, "Mixer", TODAY);
    expect(byDate.date).toBe("2027-02-01");
    expect(byDate.notes).toBe("Mixer");

    const invalid = mergeExtractedEvent({ budget: -50 }, "Small meetup", TODAY);
    expect(invalid.budget).toBe(15_000);
  });
});
