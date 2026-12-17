import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "./api";
import App from "./App";
import { saveSession } from "./session";

vi.mock("./api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./api")>();
  return {
    ...actual,
    authenticate: vi.fn(),
    getCatchPhoto: vi.fn(),
    getLeaderboard: vi.fn(),
    getMyCatches: vi.fn(),
    uploadCatch: vi.fn(),
  };
});

const user: api.User = {
  id: "11111111-1111-4111-8111-111111111111",
  nickname: "Alice",
  email: "alice@example.com",
  created_at: "2026-01-15T10:00:00Z",
  updated_at: "2026-01-15T10:00:00Z",
};
const session: api.AuthSession = { token: "token-123", user };
const aliceEntry: api.LeaderboardEntry = {
  rank: 1,
  user_id: user.id,
  nickname: "Alice",
  total_weight: 12.5,
  catch_count: 2,
};
const bobEntry: api.LeaderboardEntry = {
  rank: 2,
  user_id: "22222222-2222-4222-8222-222222222222",
  nickname: "Bob",
  total_weight: 4.25,
  catch_count: 1,
};
const catch_: api.Catch = {
  id: "33333333-3333-4333-8333-333333333333",
  user_id: user.id,
  species: "Northern Pike",
  weight_kg: 8.75,
  length_cm: 112,
  location: "Lake Huron",
  created_at: "2026-08-03T16:00:00Z",
  updated_at: "2026-08-03T16:00:00Z",
};

const mockedGetLeaderboard = vi.mocked(api.getLeaderboard);
const mockedGetMyCatches = vi.mocked(api.getMyCatches);
const mockedAuthenticate = vi.mocked(api.authenticate);
const mockedUploadCatch = vi.mocked(api.uploadCatch);
const mockedGetCatchPhoto = vi.mocked(api.getCatchPhoto);

beforeEach(() => {
  window.localStorage.clear();
  mockedGetLeaderboard.mockReset().mockResolvedValue([]);
  mockedGetMyCatches.mockReset().mockResolvedValue([]);
  mockedAuthenticate.mockReset().mockResolvedValue(session);
  mockedUploadCatch.mockReset().mockResolvedValue(catch_);
  mockedGetCatchPhoto
    .mockReset()
    .mockResolvedValue(new Blob(["photo-bytes"], { type: "image/png" }));
});

describe("TrophyCast integration", () => {
  it("renders live standings from the API and contains no demo anglers", async () => {
    mockedGetLeaderboard.mockResolvedValue([aliceEntry, bobEntry]);
    render(<App />);

    expect(await screen.findByText("Top Anglers")).toBeInTheDocument();
    expect(screen.getAllByText("Alice").length).toBeGreaterThan(0);
    expect(screen.getAllByText("12.5 kg").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Bob").length).toBeGreaterThan(0);

    const pageText = document.body.textContent ?? "";
    for (const removedDemoName of [
      "DeepWaterDave",
      "CastingQueen",
      "MuddyBoots",
      "NightCrawler99",
      "TrophyHunterX",
      "LakeMaster7",
      "BassKing_88",
    ]) {
      expect(pageText).not.toContain(removedDemoName);
    }
    expect(mockedGetLeaderboard).toHaveBeenCalledTimes(1);
  });

  it("shows a clean, actionable empty state for a fresh database", async () => {
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "NO ANGLERS ON THE BOARD YET" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create angler profile" })).toBeInTheDocument();
    expect(screen.queryByText("Top Anglers")).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain("847.3");
    expect(document.body.textContent).not.toContain("Season 2024");
  });

  it("keeps the theme selector in the footer and applies theme changes", async () => {
    const actor = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { name: "NO ANGLERS ON THE BOARD YET" });

    const header = screen.getByRole("banner");
    const footer = screen.getByRole("contentinfo");
    expect(within(header).queryByRole("group", { name: "Color theme" })).not.toBeInTheDocument();
    const selector = within(footer).getByRole("group", { name: "Color theme" });
    const neon = within(selector).getByRole("button", { name: "NEON" });
    const carbon = within(selector).getByRole("button", { name: "CARBON" });
    expect(neon).toHaveAttribute("aria-pressed", "true");
    expect(carbon).toHaveAttribute("aria-pressed", "false");

    await actor.click(carbon);
    expect(within(footer).getByRole("button", { name: "CARBON" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(within(footer).getByRole("button", { name: "NEON" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(within(header).queryByRole("group", { name: "Color theme" })).not.toBeInTheDocument();
  });

  it("shows a leaderboard error and recovers on retry", async () => {
    const actor = userEvent.setup();
    mockedGetLeaderboard
      .mockRejectedValueOnce(new api.ApiError(503, "Leaderboard database is unavailable"))
      .mockResolvedValueOnce([aliceEntry]);
    render(<App />);

    expect(await screen.findByText("Leaderboard database is unavailable")).toBeInTheDocument();
    await actor.click(screen.getByRole("button", { name: /Try again/i }));

    await waitFor(() => expect(mockedGetLeaderboard).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Top Anglers")).toBeInTheDocument();
  });

  it("registers, logs in, opens the real profile and clears the session on logout", async () => {
    const actor = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { name: "NO ANGLERS ON THE BOARD YET" });

    await actor.click(screen.getByRole("button", { name: "Sign In" }));
    const dialog = await screen.findByRole("dialog");
    await actor.click(within(dialog).getByRole("button", { name: "Register" }));
    await actor.type(within(dialog).getByLabelText(/Angler Nickname/i), "Alice");
    await actor.type(within(dialog).getByLabelText(/Email/i), "alice@example.com");
    await actor.type(within(dialog).getByLabelText(/^Password$/i), "secret123");
    await actor.click(within(dialog).getByRole("button", { name: "Start Fishing" }));

    expect(await screen.findByRole("heading", { name: "Alice" })).toBeInTheDocument();
    expect(mockedAuthenticate).toHaveBeenCalledWith("register", {
      nickname: "Alice",
      email: "alice@example.com",
      password: "secret123",
    });
    expect(await screen.findByRole("heading", { name: "NO CATCHES YET" })).toBeInTheDocument();
    expect(mockedGetMyCatches).toHaveBeenCalledWith("token-123", expect.any(AbortSignal));
    expect(JSON.parse(window.localStorage.getItem("trophycast.session.v1") ?? "{}")).toEqual(
      session,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await actor.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => {
      expect(window.localStorage.getItem("trophycast.session.v1")).toBeNull();
    });
    expect(
      await screen.findByRole("heading", { name: /TROPHY\s*BOARD/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign In" })).toBeInTheDocument();
  });

  it("keeps input and explains a failed sign-in", async () => {
    const actor = userEvent.setup();
    mockedAuthenticate.mockRejectedValueOnce(new api.ApiError(401, "invalid credentials"));
    render(<App />);
    await screen.findByRole("heading", { name: "NO ANGLERS ON THE BOARD YET" });

    await actor.click(screen.getByRole("button", { name: "Sign In" }));
    const dialog = await screen.findByRole("dialog");
    const email = within(dialog).getByLabelText(/Email/i);
    const password = within(dialog).getByLabelText(/^Password$/i);
    await actor.type(email, "alice@example.com");
    await actor.type(password, "wrong-password");
    await actor.click(within(dialog).getByRole("button", { name: "Enter the Water" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("invalid credentials");
    expect(email).toHaveValue("alice@example.com");
    expect(password).toHaveValue("wrong-password");
    expect(screen.queryByRole("heading", { name: "Alice" })).not.toBeInTheDocument();
  });

  it("uploads a real photo and location, shows recognition results and refreshes live data", async () => {
    const actor = userEvent.setup();
    saveSession(session);
    let saved = false;
    mockedGetLeaderboard.mockImplementation(async () => (saved ? [aliceEntry] : []));
    mockedGetMyCatches.mockImplementation(async () => (saved ? [catch_] : []));
    mockedUploadCatch.mockImplementation(async () => {
      saved = true;
      return catch_;
    });
    render(<App />);
    await waitFor(() =>
      expect(mockedGetMyCatches).toHaveBeenCalledWith("token-123", expect.any(AbortSignal)),
    );

    await actor.click(screen.getByRole("button", { name: "Log Catch" }));
    const dialog = await screen.findByRole("dialog", { name: "LOG A CATCH" });
    expect(within(dialog).queryByLabelText(/Species/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/Weight/i)).not.toBeInTheDocument();

    const photo = new File(["png-bytes"], "pike.png", { type: "image/png" });
    await actor.upload(within(dialog).getByLabelText(/Choose fish photo/i), photo);
    expect(within(dialog).getByAltText("Selected catch preview")).toBeInTheDocument();
    await actor.type(within(dialog).getByLabelText(/Location/i), "Lake Huron");
    await actor.click(within(dialog).getByRole("button", { name: "Submit Catch" }));

    await waitFor(() =>
      expect(mockedUploadCatch).toHaveBeenCalledWith("token-123", {
        photo: expect.any(File),
        location: "Lake Huron",
      }),
    );
    expect(
      await within(dialog).findByRole("heading", { name: "CATCH LOGGED!" }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/classifier recorded a Northern Pike at Lake Huron/)).toBeInTheDocument();
    expect(within(dialog).getAllByText("8.75 kg").length).toBeGreaterThan(0);
    expect(within(dialog).getByText("112 cm")).toBeInTheDocument();

    await waitFor(() => expect(mockedGetLeaderboard).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(mockedGetMyCatches).toHaveBeenCalledWith("token-123", expect.any(AbortSignal)),
    );
    expect(mockedGetMyCatches.mock.calls.length).toBeGreaterThanOrEqual(2);

    await actor.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await screen.findByText("Top Anglers")).toBeInTheDocument();
  });

  it("renders the signed-in angler's persisted catches and authenticated photos", async () => {
    const actor = userEvent.setup();
    saveSession(session);
    mockedGetLeaderboard.mockResolvedValue([aliceEntry]);
    mockedGetMyCatches.mockResolvedValue([catch_]);
    render(<App />);

    await actor.click(screen.getByRole("button", { name: "My Profile" }));
    expect(await screen.findByRole("heading", { name: "Alice" })).toBeInTheDocument();
    expect(screen.getByText("Rank #1 · All Time")).toBeInTheDocument();
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    expect(screen.getAllByText("8.75 kg").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("112 cm").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Northern Pike").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Lake Huron")).toBeInTheDocument();
    expect(screen.getByText("1 entry")).toBeInTheDocument();
    expect(
      await screen.findByAltText("Northern Pike caught at Lake Huron"),
    ).toBeInTheDocument();
    expect(mockedGetCatchPhoto).toHaveBeenCalledWith(
      "token-123",
      catch_.id,
      expect.any(AbortSignal),
    );
  });

  it("drops an expired saved session when the protected API rejects it", async () => {
    saveSession(session);
    mockedGetLeaderboard.mockResolvedValue([aliceEntry]);
    mockedGetMyCatches.mockRejectedValue(new api.ApiError(401, "invalid token"));
    render(<App />);

    await waitFor(() => {
      expect(window.localStorage.getItem("trophycast.session.v1")).toBeNull();
    });
    expect(await screen.findByRole("button", { name: "Sign in to compete" })).toBeInTheDocument();
    expect(mockedGetMyCatches).toHaveBeenCalledWith("token-123", expect.any(AbortSignal));
  });
});
