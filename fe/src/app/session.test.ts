import { describe, expect, it } from "vitest";
import type { AuthSession } from "./api";
import { loadSession, saveSession } from "./session";

const session: AuthSession = {
  token: "jwt-token",
  user: {
    id: "user-1",
    nickname: "Alice",
    email: "alice@example.com",
    created_at: "2026-01-15T10:00:00Z",
    updated_at: "2026-01-15T10:00:00Z",
  },
};

describe("session storage", () => {
  it("round-trips a valid session", () => {
    saveSession(session);
    expect(loadSession()).toEqual(session);
  });

  it("clears a saved session on logout", () => {
    saveSession(session);
    saveSession(null);
    expect(loadSession()).toBeNull();
  });

  it.each(["not json", "{}", '{"token":""}', '{"token":"x","user":{"id":"1"}}'])(
    "rejects malformed storage value %s",
    (raw) => {
      window.localStorage.setItem("trophycast.session.v1", raw);
      expect(loadSession()).toBeNull();
    },
  );
});
