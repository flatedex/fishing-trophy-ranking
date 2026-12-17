import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  authenticate,
  getCatchPhoto,
  getLeaderboard,
  getMyCatches,
  login,
  uploadCatch,
  type Catch,
  type LeaderboardEntry,
  type User,
} from "./api";

const alice: User = {
  id: "11111111-1111-4111-8111-111111111111",
  nickname: "Alice",
  email: "alice@example.com",
  created_at: "2026-01-15T10:00:00Z",
  updated_at: "2026-01-15T10:00:00Z",
};

const catch_: Catch = {
  id: "22222222-2222-4222-8222-222222222222",
  user_id: alice.id,
  species: "Northern Pike",
  weight_kg: 8.75,
  length_cm: 112,
  location: "Lake Huron",
  created_at: "2026-08-03T16:00:00Z",
  updated_at: "2026-08-03T16:00:00Z",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("API client", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads the public leaderboard from the versioned API prefix", async () => {
    const entries: LeaderboardEntry[] = [
      { rank: 1, user_id: alice.id, nickname: "Alice", total_weight: 8.75, catch_count: 1 },
    ];
    fetchMock.mockResolvedValue(jsonResponse(entries));

    await expect(getLeaderboard()).resolves.toEqual(entries);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/leaderboard");
    expect(init.method).toBeUndefined();
    expect(new Headers(init.headers).has("Authorization")).toBe(false);
  });

  it("registers with JSON, then logs in to obtain a session token", async () => {
    const input = { nickname: "Alice", email: "alice@example.com", password: "secret123" };
    const session = { token: "jwt-token", user: alice };
    fetchMock
      .mockResolvedValueOnce(jsonResponse(alice, 201))
      .mockResolvedValueOnce(jsonResponse(session));

    await expect(authenticate("register", input)).resolves.toEqual(session);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [registerURL, registerInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(registerURL).toBe("/api/auth/register");
    expect(registerInit.method).toBe("POST");
    expect(JSON.parse(registerInit.body as string)).toEqual(input);
    expect(new Headers(registerInit.headers).get("Content-Type")).toBe("application/json");

    const [loginURL, loginInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(loginURL).toBe("/api/auth/login");
    expect(JSON.parse(loginInit.body as string)).toEqual({
      email: input.email,
      password: input.password,
    });
  });

  it("logs in without registering when the mode is login", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ token: "jwt-token", user: alice }));
    const input = { email: "alice@example.com", password: "secret123" };

    await authenticate("login", input);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/auth/login");
  });

  it("sends the bearer token for private catches", async () => {
    fetchMock.mockResolvedValue(jsonResponse([catch_]));

    await expect(getMyCatches("jwt-token")).resolves.toEqual([catch_]);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/catches");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer jwt-token");
  });

  it("uploads multipart photo and location without overriding the browser boundary", async () => {
    fetchMock.mockResolvedValue(jsonResponse(catch_, 201));
    const photo = new File(["fake png bytes"], "fish.png", { type: "image/png" });

    await expect(uploadCatch("jwt-token", { photo, location: "Lake Huron" })).resolves.toEqual(catch_);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/catches");
    expect(init.method).toBe("POST");
    const headers = new Headers(init.headers);
    expect(headers.get("Authorization")).toBe("Bearer jwt-token");
    expect(headers.has("Content-Type")).toBe(false);
    expect(init.body).toBeInstanceOf(FormData);
    const form = init.body as FormData;
    expect(form.get("location")).toBe("Lake Huron");
    const uploaded = form.get("photo");
    expect(uploaded).toBeInstanceOf(File);
    expect((uploaded as File).name).toBe("fish.png");
  });

  it("downloads a private photo as a blob", async () => {
    fetchMock.mockResolvedValue(
      new Response(new Blob(["photo-bytes"], { type: "image/png" }), {
        status: 200,
        headers: { "Content-Type": "image/png" },
      }),
    );

    const blob = await getCatchPhoto("jwt-token", catch_.id);
    expect(blob.size).toBeGreaterThan(0);
    expect(blob.type).toBe("image/png");

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`/api/catches/${catch_.id}/photo`);
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer jwt-token");
  });

  it("surfaces the backend error message with its HTTP status", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "invalid credentials" }, 401));

    const failure = login({ email: "alice@example.com", password: "wrong" });
    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({
      status: 401,
      message: "invalid credentials",
    });
  });

  it("uses a readable error when the network or proxy is unavailable", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(getLeaderboard()).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
      message: "Cannot reach the API. Make sure the backend is running.",
    });
  });

  it("falls back to the HTTP status for non-JSON failures", async () => {
    fetchMock.mockResolvedValue(new Response("Bad gateway", { status: 502 }));

    await expect(getLeaderboard()).rejects.toMatchObject({
      status: 502,
      message: "Request failed with status 502",
    });
  });
});
