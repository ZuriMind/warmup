import { describe, expect, it } from "vitest";

import {
  firstName,
  formatDueDate,
  isOverdue,
  normalizeEmail,
  safeNextPath,
  todayKey,
} from "./utils";

describe("safeNextPath", () => {
  it("keeps internal paths and query strings", () => {
    expect(safeNextPath("/lists/123?filter=open")).toBe(
      "/lists/123?filter=open",
    );
  });

  it("falls back for external, protocol-relative and malformed values", () => {
    expect(safeNextPath("https://evil.example")).toBe("/lists");
    expect(safeNextPath("//evil.example")).toBe("/lists");
    expect(safeNextPath("/\\evil.example")).toBe("/lists");
    expect(safeNextPath("javascript:alert(1)")).toBe("/lists");
    expect(safeNextPath(undefined)).toBe("/lists");
  });
});

describe("normalizeEmail", () => {
  it("trims and lowercases addresses", () => {
    expect(normalizeEmail("  Demo@Example.COM ")).toBe("demo@example.com");
  });
});

describe("isOverdue", () => {
  it("is true for past due open items only", () => {
    expect(isOverdue("2026-01-01", false, "2026-01-02")).toBe(true);
    expect(isOverdue("2026-01-01", true, "2026-01-02")).toBe(false);
    expect(isOverdue("2026-01-03", false, "2026-01-02")).toBe(false);
    expect(isOverdue(null, false, "2026-01-02")).toBe(false);
  });
});

describe("formatDueDate", () => {
  it("labels today and tomorrow", () => {
    const today = todayKey();
    expect(formatDueDate(today)).toBe("today");
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(formatDueDate(todayKey(tomorrow))).toBe("tomorrow");
  });
});

describe("firstName", () => {
  it("turns an email local part into a readable name", () => {
    expect(firstName("samuel.onoja@example.com")).toBe("Samuel Onoja");
    expect(firstName(null)).toBe("there");
  });
});
