export interface User {
  id: string;
  nickname: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface Catch {
  id: string;
  user_id: string;
  species: string;
  weight_kg: number;
  length_cm: number | null;
  location: string;
  created_at: string;
  updated_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  nickname: string;
  total_weight: number;
  catch_count: number;
}

export interface AuthSession {
  token: string;
  user: User;
}

export type AuthMode = "login" | "register";

export interface AuthInput {
  nickname?: string;
  email: string;
  password: string;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const API_BASE = (import.meta.env.VITE_API_BASE ?? "/api").replace(/\/+$/, "");

async function errorText(response: Response): Promise<string> {
  try {
    const payload: unknown = await response.json();
    if (
      payload !== null &&
      typeof payload === "object" &&
      "error" in payload &&
      typeof payload.error === "string"
    ) {
      return payload.error;
    }
  } catch {
    // The fallback below is used for non-JSON proxy or server errors.
  }
  return `Request failed with status ${response.status}`;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (
    init.body &&
    !(init.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError(0, "Cannot reach the API. Make sure the backend is running.");
  }

  if (!response.ok) {
    throw new ApiError(response.status, await errorText(response));
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export function registerAccount(input: AuthInput): Promise<User> {
  return request<User>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function login(input: AuthInput): Promise<AuthSession> {
  return request<AuthSession>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

// Registration returns the created user; logging in right after gives the UI a token.
export async function authenticate(
  mode: AuthMode,
  input: AuthInput,
): Promise<AuthSession> {
  if (mode === "register") {
    await registerAccount(input);
  }
  return login({ email: input.email, password: input.password });
}

export function getLeaderboard(signal?: AbortSignal): Promise<LeaderboardEntry[]> {
  return request<LeaderboardEntry[]>("/leaderboard", { signal });
}

export function getMyCatches(
  token: string,
  signal?: AbortSignal,
): Promise<Catch[]> {
  return request<Catch[]>("/catches", { signal }, token);
}

export function uploadCatch(
  token: string,
  input: { photo: File; location: string },
): Promise<Catch> {
  const form = new FormData();
  form.append("photo", input.photo, input.photo.name);
  form.append("location", input.location);
  return request<Catch>("/catches", { method: "POST", body: form }, token);
}

export async function getCatchPhoto(
  token: string,
  catchID: string,
  signal?: AbortSignal,
): Promise<Blob> {
  let response: Response;
  try {
    response = await fetch(
      `${API_BASE}/catches/${encodeURIComponent(catchID)}/photo`,
      {
        headers: { Authorization: `Bearer ${token}` },
        signal,
      },
    );
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError(0, "Cannot reach the API. Make sure the backend is running.");
  }
  if (!response.ok) {
    throw new ApiError(response.status, await errorText(response));
  }
  return response.blob();
}
