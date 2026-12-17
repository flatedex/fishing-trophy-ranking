import { MapPin, RefreshCw, Ruler, Star, Upload, Weight } from "lucide-react";
import type { AuthSession, Catch, LeaderboardEntry } from "../api";
import { Avatar } from "../components/Avatar";
import { CatchPhoto } from "../components/CatchPhoto";
import { StatBadge } from "../components/StatBadge";
import { formatDate, formatMemberSince, formatWeight } from "../format";
import type { VariantConfig } from "../theme";

function summarizeCatches(catches: Catch[]) {
  let totalWeight = 0;
  let bestWeight = 0;
  let bestSpecies = "";
  for (const catch_ of catches) {
    totalWeight += catch_.weight_kg;
    if (catch_.weight_kg > bestWeight) {
      bestWeight = catch_.weight_kg;
      bestSpecies = catch_.species;
    }
  }
  return { totalWeight, bestSpecies };
}

function CatchCard({
  catch_,
  token,
  v,
}: {
  catch_: Catch;
  token: string;
  v: VariantConfig;
}) {
  return (
    <article className={`${v.cardBg} ${v.cardBorder} overflow-hidden transition-all duration-200`}>
      <CatchPhoto catch_={catch_} token={token} v={v} />
      <div className="p-4 flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2">
          <div className="min-w-0">
            <div
              className={`${v.monoFont} text-[10px] text-white/40 uppercase tracking-widest flex items-center gap-1`}
            >
              <Weight size={9} /> Weight
            </div>
            <div className={`${v.monoFont} font-bold text-sm ${v.accentText}`}>
              {formatWeight(catch_.weight_kg)} kg
            </div>
          </div>
          <div className="min-w-0">
            <div
              className={`${v.monoFont} text-[10px] text-white/40 uppercase tracking-widest flex items-center gap-1`}
            >
              <Ruler size={9} /> Length
            </div>
            <div className={`${v.monoFont} font-bold text-sm text-white`}>
              {catch_.length_cm === null ? "—" : `${catch_.length_cm} cm`}
            </div>
          </div>
          <div className="min-w-0">
            <div className={`${v.monoFont} text-[10px] text-white/40 uppercase tracking-widest`}>
              Date
            </div>
            <div className={`${v.monoFont} text-xs text-white/60 whitespace-nowrap`}>
              {formatDate(catch_.created_at)}
            </div>
          </div>
        </div>
        <div className={`border-t ${v.divider} pt-3 flex items-start gap-1.5`}>
          <MapPin size={11} className="mt-0.5 shrink-0" style={{ color: v.accentHex }} />
          <span className="text-xs text-white/50 font-['DM_Sans'] break-words">{catch_.location}</span>
        </div>
      </div>
    </article>
  );
}

export function ProfilePage({
  v,
  session,
  entry,
  catches,
  catchesStatus,
  catchesError,
  onRetryCatches,
  onOpenUpload,
}: {
  v: VariantConfig;
  session: AuthSession;
  entry: LeaderboardEntry | undefined;
  catches: Catch[];
  catchesStatus: "idle" | "loading" | "ready" | "error";
  catchesError: string;
  onRetryCatches: () => void;
  onOpenUpload: () => void;
}) {
  const summary = summarizeCatches(catches);
  const totalWeight = catchesStatus === "ready" ? summary.totalWeight : (entry?.total_weight ?? 0);
  const catchCount = catchesStatus === "ready" ? catches.length : (entry?.catch_count ?? 0);
  const bestSpecies = summary.bestSpecies || "—";
  const rankLabel = entry ? `#${entry.rank}` : "—";

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 flex flex-col gap-8">
      <div className={`${v.cardBg} ${v.cardBorder} overflow-hidden`}>
        <div className={v.accentBg} style={{ height: "0.5rem" }} />
        <div className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="relative self-start">
              <Avatar nickname={session.user.nickname} size="xl" />
              <div
                aria-hidden="true"
                className="absolute -bottom-1 -right-1 w-6 h-6 flex items-center justify-center"
                style={{ backgroundColor: v.accentHex }}
              >
                <Star size={12} fill="black" strokeWidth={0} />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className={`${v.monoFont} text-xs ${v.accentText} uppercase tracking-widest mb-1`}>
                Rank {rankLabel} · All Time
              </div>
              <h1 className={`${v.headingFont} text-3xl sm:text-4xl text-white break-words`}>
                {session.user.nickname}
              </h1>
              <div className="flex flex-wrap gap-2 mt-3">
                <span className={`${v.tagStyle} px-2.5 py-1 break-all`}>{session.user.email}</span>
                <span className={`${v.tagStyle} px-2.5 py-1`}>
                  {formatMemberSince(session.user.created_at)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenUpload}
              className={`px-5 py-2.5 ${v.btnPrimary} transition-all duration-200 flex items-center gap-2 text-sm self-start`}
            >
              <Upload size={14} strokeWidth={3} />
              New Catch
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatBadge label="Total Weight" value={`${formatWeight(totalWeight)} kg`} v={v} />
        <StatBadge label="Total Catches" value={`${catchCount}`} v={v} />
        <StatBadge label="Best Species" value={bestSpecies} v={v} />
        <StatBadge label="Global Rank" value={rankLabel} v={v} />
      </div>

      <section aria-labelledby="my-catches-heading">
        <div className="flex items-center justify-between mb-4 gap-4">
          <h2 id="my-catches-heading" className={`${v.headingFont} text-2xl text-white`}>
            MY CATCHES
          </h2>
          <div className={`${v.monoFont} text-xs text-white/40 uppercase tracking-widest whitespace-nowrap`}>
            {catchCount} {catchCount === 1 ? "entry" : "entries"}
          </div>
        </div>

        {catchesStatus === "loading" && (
          <div role="status" className={`${v.cardBg} ${v.cardBorder} p-10 text-center text-sm text-white/50`}>
            Loading your catches…
          </div>
        )}

        {catchesStatus === "error" && (
          <div role="alert" className="border border-[#FF4D4D]/40 bg-[#FF4D4D]/5 p-8 flex flex-col items-center gap-3 text-center">
            <p className="text-sm text-[#FFB4B4]">{catchesError}</p>
            <button
              type="button"
              onClick={onRetryCatches}
              className={`flex items-center gap-2 px-5 py-2.5 ${v.btnPrimary} text-sm`}
            >
              <RefreshCw size={14} /> Try again
            </button>
          </div>
        )}

        {catchesStatus === "ready" && catches.length === 0 && (
          <div className={`${v.cardBg} ${v.cardBorder} p-10 flex flex-col items-center gap-4 text-center`}>
            <div aria-hidden="true" className={`text-4xl ${v.accentText}`}>
              🐟
            </div>
            <h3 className={`${v.headingFont} text-xl text-white`}>NO CATCHES YET</h3>
            <p className="max-w-sm text-sm leading-relaxed text-white/50">
              Upload a fish photo and the classifier will add its species and measurements to
              your profile.
            </p>
            <button
              type="button"
              onClick={onOpenUpload}
              className={`px-5 py-2.5 ${v.btnPrimary} transition-all duration-200 flex items-center gap-2 text-sm`}
            >
              <Upload size={14} /> Log your first catch
            </button>
          </div>
        )}

        {catchesStatus === "ready" && catches.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {catches.map((catch_) => (
              <CatchCard key={catch_.id} catch_={catch_} token={session.token} v={v} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
