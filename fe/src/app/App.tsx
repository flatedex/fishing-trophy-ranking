import { useCallback, useEffect, useState } from "react";
import {
  ApiError,
  getLeaderboard,
  getMyCatches,
  type AuthMode,
  type AuthSession,
  type Catch,
  type LeaderboardEntry,
} from "./api";
import { getErrorMessage } from "./format";
import { AuthModal } from "./modals/AuthModal";
import { UploadModal } from "./modals/UploadModal";
import { LeaderboardPage } from "./pages/LeaderboardPage";
import { ProfilePage } from "./pages/ProfilePage";
import { Footer } from "./sections/Footer";
import { Header, type Page } from "./sections/Header";
import { TickerBanner } from "./sections/TickerBanner";
import { loadSession, saveSession } from "./session";
import { VARIANTS, type Variant } from "./theme";

type BoardStatus = "loading" | "ready" | "error";
type CatchesStatus = "idle" | "loading" | "ready" | "error";

export default function App() {
  const [variant, setVariant] = useState<Variant>("neon");
  const [page, setPage] = useState<Page>("leaderboard");
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [showUpload, setShowUpload] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(() => loadSession());
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [boardStatus, setBoardStatus] = useState<BoardStatus>("loading");
  const [boardError, setBoardError] = useState("");
  const [catches, setCatches] = useState<Catch[]>([]);
  const [catchesStatus, setCatchesStatus] = useState<CatchesStatus>("idle");
  const [catchesError, setCatchesError] = useState("");
  const [boardReload, setBoardReload] = useState(0);
  const [catchesReload, setCatchesReload] = useState(0);

  const v = VARIANTS[variant];
  const sessionToken = session?.token;

  useEffect(() => {
    const controller = new AbortController();
    setBoardStatus("loading");
    setBoardError("");

    getLeaderboard(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) {
          return;
        }
        setEntries(result);
        setBoardStatus("ready");
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        setBoardStatus("error");
        setBoardError(getErrorMessage(requestError));
      });

    return () => controller.abort();
  }, [boardReload]);

  useEffect(() => {
    if (!sessionToken) {
      setCatches([]);
      setCatchesStatus("idle");
      setCatchesError("");
      return;
    }

    const controller = new AbortController();
    setCatchesStatus("loading");
    setCatchesError("");

    getMyCatches(sessionToken, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) {
          return;
        }
        setCatches(result);
        setCatchesStatus("ready");
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        if (requestError instanceof ApiError && requestError.status === 401) {
          saveSession(null);
          setSession(null);
          setCatches([]);
          setCatchesStatus("idle");
          return;
        }
        setCatchesStatus("error");
        setCatchesError(getErrorMessage(requestError));
      });

    return () => controller.abort();
  }, [catchesReload, sessionToken]);

  const refreshBoard = useCallback(() => {
    setBoardReload((value) => value + 1);
  }, []);

  const refreshCatches = useCallback(() => {
    setCatchesReload((value) => value + 1);
  }, []);

  const openAuth = useCallback((mode: AuthMode = "login") => {
    setAuthMode(mode);
    setShowAuth(true);
  }, []);

  const handleAuthenticated = useCallback((nextSession: AuthSession) => {
    setSession(nextSession);
    saveSession(nextSession);
    setShowAuth(false);
    setShowUpload(false);
    setPage("profile");
    setBoardReload((value) => value + 1);
  }, []);

  const handleLogout = useCallback(() => {
    saveSession(null);
    setSession(null);
    setCatches([]);
    setCatchesStatus("idle");
    setShowUpload(false);
    setPage("leaderboard");
  }, []);

  const openUpload = useCallback(() => {
    if (!session) {
      openAuth("login");
      return;
    }
    setShowUpload(true);
  }, [openAuth, session]);

  const handleUploaded = useCallback(() => {
    refreshBoard();
    refreshCatches();
  }, [refreshBoard, refreshCatches]);

  const currentEntry = session
    ? entries.find((entry) => entry.user_id === session.user.id)
    : undefined;

  return (
    <div className={`min-h-screen ${v.rootBg} font-['DM_Sans'] transition-colors duration-500`}>
      <Header
        v={v}
        variant={variant}
        onVariantChange={setVariant}
        page={page}
        onPageChange={setPage}
        isLoggedIn={session !== null}
        nickname={session?.user.nickname ?? ""}
        onOpenAuth={() => openAuth("login")}
        onLogout={handleLogout}
        onOpenUpload={openUpload}
      />
      <TickerBanner v={v} entries={entries} status={boardStatus} />

      <main>
        {page === "leaderboard" && (
          <LeaderboardPage
            v={v}
            entries={entries}
            status={boardStatus}
            error={boardError}
            onRetry={refreshBoard}
            isLoggedIn={session !== null}
            onOpenUpload={openUpload}
            onOpenAuth={openAuth}
          />
        )}
        {page === "profile" &&
          (session ? (
            <ProfilePage
              v={v}
              session={session}
              entry={currentEntry}
              catches={catches}
              catchesStatus={catchesStatus}
              catchesError={catchesError}
              onRetryCatches={refreshCatches}
              onOpenUpload={openUpload}
            />
          ) : (
            <div className="max-w-5xl mx-auto px-4 py-24 text-center flex flex-col items-center gap-6">
              <h1 className={`${v.headingFont} text-4xl text-white`}>
                SIGN IN TO VIEW YOUR PROFILE
              </h1>
              <p className="text-white/50 font-['DM_Sans']">
                Log in or create an account to track your catches.
              </p>
              <button
                type="button"
                onClick={() => openAuth("login")}
                className={`px-8 py-3 ${v.btnPrimary} transition-all duration-200`}
              >
                Sign In
              </button>
            </div>
          ))}
      </main>

      <Footer v={v} />

      {showAuth && (
        <AuthModal
          key={authMode}
          v={v}
          initialMode={authMode}
          onClose={() => setShowAuth(false)}
          onAuthenticated={handleAuthenticated}
        />
      )}
      {showUpload && session && (
        <UploadModal
          v={v}
          token={session.token}
          onClose={() => setShowUpload(false)}
          onUploaded={handleUploaded}
        />
      )}
    </div>
  );
}
