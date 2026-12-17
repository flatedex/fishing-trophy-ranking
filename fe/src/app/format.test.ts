import { describe, expect, it } from "vitest";
import { ApiError } from "./api";
import {
  avatarColor,
  formatDate,
  formatMemberSince,
  formatWeight,
  getErrorMessage,
  getInitials,
} from "./format";

describe("presentation helpers", () => {
  it("builds stable initials and avatar colors", () => {
    expect(getInitials("Alice")).toBe("AL");
    expect(getInitials("Deep Water Dave")).toBe("DD");
    expect(getInitials("  ")).toBe("?");
    expect(avatarColor("Alice")).toBe(avatarColor("Alice"));
    expect(avatarColor("Alice")).toMatch(/^#[0-9A-F]{6}$/);
  });

  it("formats weights without fake precision", () => {
    expect(formatWeight(3.5)).toBe("3.5");
    expect(formatWeight(9.75)).toBe("9.75");
    expect(formatWeight(12)).toBe("12");
    expect(formatWeight(Number.NaN)).toBe("0");
  });

  it("formats invalid dates without throwing", () => {
    expect(formatDate("not-a-date")).toBe("not-a-date");
    expect(formatMemberSince("not-a-date")).toBe("Member");
    expect(formatDate("2026-08-03T16:00:00Z")).toContain("2026");
  });

  it("uses API error messages and a generic fallback", () => {
    expect(getErrorMessage(new ApiError(409, "email or nickname is already in use"))).toBe(
      "email or nickname is already in use",
    );
    expect(getErrorMessage(new Error("boom"))).toBe("boom");
    expect(getErrorMessage(null)).toBe("Something went wrong. Please try again.");
  });
});
