import type { AuthSession } from "./api";

const SESSION_KEY = "trophycast.session.v1";

export function loadSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed === null ||
      typeof parsed !== "object" ||
      !("token" in parsed) ||
      typeof parsed.token !== "string" ||
      parsed.token.length === 0 ||
      !("user" in parsed) ||
      parsed.user === null ||
      typeof parsed.user !== "object" ||
      !("id" in parsed.user) ||
      typeof parsed.user.id !== "string" ||
      !("nickname" in parsed.user) ||
      typeof parsed.user.nickname !== "string" ||
      !("email" in parsed.user) ||
      typeof parsed.user.email !== "string"
    ) {
      return null;
    }
    return parsed as AuthSession;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession | null): void {
  try {
    if (session) {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Storage may be disabled; the in-memory session still works for this tab.
  }
}
