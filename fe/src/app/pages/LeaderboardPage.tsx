import { RefreshCw, Upload } from "lucide-react";
import type { AuthMode, LeaderboardEntry } from "../api";
import { Avatar } from "../components/Avatar";
import { formatWeight } from "../format";
import type { VariantConfig } from "../theme";

type BoardStatus = "loading" | "ready" | "error";

export function LeaderboardPage({
  v,
  entries,
  status,
  error,
  onRetry,
  isLoggedIn,
  onOpenUpload,
  onOpenAuth,
}: {
  v: VariantConfig;
  entries: LeaderboardEntry[];
  status: BoardStatus;
  error: string;
  onRetry: () => void;
  isLoggedIn: boolean;
  onOpenUpload: () => void;
  onOpenAuth: (mode?: AuthMode) => void;
}) {
  const top3 = entries.slice(0, 3);
  type PodiumSlot = {
    entry: LeaderboardEntry;
    height: string;
    rankStyle: string;
    rankColor: string;
  };
  const podium: PodiumSlot[] = [];
  if (top3[1]) {
    podium.push({
      entry: top3[1],
      height: "h-28",
      rankStyle: v.podiumBg2,
      rankColor: v.rankSilver,
    });
  }
  if (top3[0]) {
    podium.push({
      entry: top3[0],
      height: "h-40",
      rankStyle: v.podiumBg1,
      rankColor: v.rankGold,
    });
  }
  if (top3[2]) {
    podium.push({
      entry: top3[2],
      height: "h-20",
      rankStyle: v.podiumBg3,
      rankColor: v.rankBronze,
    });
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 flex flex-col gap-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className={`${v.monoFont} text-xs ${v.accentText} uppercase tracking-[0.3em] mb-2`}>
            All-Time Rankings
          </div>
          <h1 className={`${v.headingFont} text-4xl sm:text-6xl text-white leading-none`}>
            TROPHY
            <br />
            BOARD
          </h1>
        </div>
        <div className="flex flex-col items-start sm:items-end gap-2">
          <div className={`${v.tagStyle} px-3 py-1.5`}>
            {new Date().getFullYear()} · Live standings
          </div>
          {isLoggedIn ? (
            <button
              type="button"
              onClick={onOpenUpload}
              className={`px-5 py-2.5 ${v.btnPrimary} transition-all duration-200 flex items-center gap-2 text-sm`}
            >
              <Upload size={14} strokeWidth={3} />
              Log a Catch
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth("login")}
              className={`px-5 py-2.5 border ${v.accentBorder} ${v.accentText} text-sm font-['DM_Sans'] font-semibold hover:bg-white/5 transition-colors`}
            >
              Sign in to compete
            </button>
          )}
        </div>
      </div>

      {status === "loading" && (
        <div
          role="status"
          aria-live="polite"
          className={`${v.cardBg} ${v.cardBorder} flex items-center justify-center gap-3 p-12 text-white/60`}
        >
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white/80 motion-reduce:animate-none"
          />
          Loading the live leaderboard…
        </div>
      )}

      {status === "error" && (
        <div
          role="alert"
          className={`${v.cardBg} border border-[#FF4D4D]/40 p-8 flex flex-col items-center gap-4 text-center`}
        >
          <div className={`${v.headingFont} text-2xl text-white`}>
            THE BOARD IS OUT OF REACH
          </div>
          <p className="max-w-md text-sm text-white/55">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className={`flex items-center gap-2 px-5 py-2.5 ${v.btnPrimary} text-sm`}
          >
            <RefreshCw size={14} /> Try again
          </button>
        </div>
      )}

      {status === "ready" && entries.length === 0 && (
        <div className={`${v.cardBg} ${v.cardBorder} p-10 sm:p-14 flex flex-col items-center gap-4 text-center`}>
          <div aria-hidden="true" className={`text-5xl ${v.accentText}`}>
            🎣
          </div>
          <h2 className={`${v.headingFont} text-3xl text-white`}>NO ANGLERS ON THE BOARD YET</h2>
          <p className="max-w-md text-sm leading-relaxed text-white/55">
            Standings are built from real uploaded catches. Be the first to create an angler
            profile and log a trophy.
          </p>
          <button
            type="button"
            onClick={isLoggedIn ? onOpenUpload : () => onOpenAuth("register")}
            className={`mt-2 px-6 py-3 ${v.btnPrimary} transition-all duration-200 flex items-center gap-2 text-sm`}
          >
            {isLoggedIn ? (
              <>
                <Upload size={14} /> Log your first catch
              </>
            ) : (
              "Create angler profile"
            )}
          </button>
        </div>
      )}

      {status === "ready" && entries.length > 0 && (
        <>
          <div className={`${v.cardBg} ${v.cardBorder} p-6`}>
            <div className={`${v.monoFont} text-xs ${v.accentText} uppercase tracking-widest mb-6`}>
              Top Anglers
            </div>
            <div className="flex items-end justify-center gap-3 sm:gap-6">
              {podium.map((slot) => (
                <div
                  key={slot.entry.user_id}
                  className="flex flex-col items-center gap-3 flex-1 max-w-[160px] min-w-0"
                >
                  <div className="flex flex-col items-center gap-2">
                    <div
                      className={`${v.monoFont} text-xs uppercase tracking-widest`}
                      style={{ color: slot.rankColor }}
                    >
                      #{slot.entry.rank}
                    </div>
                    <Avatar nickname={slot.entry.nickname} size="lg" />
                    <div className="text-center">
                      <div className="text-white text-xs sm:text-sm font-bold font-['DM_Sans'] truncate max-w-[120px]">
                        {slot.entry.nickname}
                      </div>
                      <div className={`${v.monoFont} text-xs`} style={{ color: slot.rankColor }}>
                        {formatWeight(slot.entry.total_weight)} kg
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-full ${slot.rankStyle} ${slot.height} flex items-center justify-center`}
                  >
                    <span
                      className={`${v.headingFont} text-2xl sm:text-3xl`}
                      style={{ color: slot.rankColor }}
                    >
                      {slot.entry.rank}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`${v.cardBg} ${v.cardBorder} overflow-hidden`}>
            <div
              className={`grid grid-cols-[2.5rem_minmax(0,1fr)_auto_auto] gap-3 border-b ${v.divider} px-4 sm:px-6 py-3`}
            >
              {["#", "Angler", "Total Weight", "Catches"].map((column, index) => (
                <div
                  key={column}
                  className={`${v.monoFont} text-[10px] sm:text-xs ${v.accentText} uppercase tracking-widest ${
                    index === 0 ? "text-center" : index >= 2 ? "text-right" : "text-left"
                  }`}
                >
                  {column}
                </div>
              ))}
            </div>
            {entries.map((entry) => (
              <div
                key={entry.user_id}
                className={`grid grid-cols-[2.5rem_minmax(0,1fr)_auto_auto] gap-3 border-b ${v.divider} px-4 sm:px-6 py-4 items-center hover:bg-white/3 transition-colors`}
              >
                <div
                  className={`${v.headingFont} text-lg text-center`}
                  style={{
                    color:
                      entry.rank === 1
                        ? v.rankGold
                        : entry.rank === 2
                          ? v.rankSilver
                          : entry.rank === 3
                            ? v.rankBronze
                            : "#666",
                  }}
                >
                  {entry.rank}
                </div>
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar nickname={entry.nickname} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white font-['DM_Sans']">
                      {entry.nickname}
                    </div>
                    <div className="truncate text-[10px] text-white/35 font-['JetBrains_Mono'] uppercase tracking-widest">
                      {entry.catch_count === 1 ? "1 logged catch" : `${entry.catch_count} logged catches`}
                    </div>
                  </div>
                </div>
                <div className={`${v.monoFont} font-bold text-sm ${v.accentText} whitespace-nowrap text-right`}>
                  {formatWeight(entry.total_weight)} kg
                </div>
                <div className={`${v.monoFont} text-sm text-white/60 whitespace-nowrap text-right`}>
                  {entry.catch_count}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
