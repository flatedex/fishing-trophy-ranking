import type { LeaderboardEntry } from "../api";
import { formatWeight } from "../format";
import type { VariantConfig } from "../theme";

export function TickerBanner({
  v,
  entries,
  status,
}: {
  v: VariantConfig;
  entries: LeaderboardEntry[];
  status: "loading" | "ready" | "error";
}) {
  let items: string[];
  if (status === "loading") {
    items = ["Loading live standings…"];
  } else if (status === "error") {
    items = ["Live standings are temporarily unavailable"];
  } else if (entries.length === 0) {
    items = ["No catches yet — be the first name on the board"];
  } else {
    items = entries
      .slice(0, 5)
      .map(
        (entry) =>
          `#${entry.rank} ${entry.nickname} · ${formatWeight(entry.total_weight)} kg · ${entry.catch_count} ${entry.catch_count === 1 ? "catch" : "catches"}`,
      );
  }
  const repeated = [...items, ...items];

  return (
    <div
      aria-label="Live leaderboard ticker"
      className={`overflow-hidden border-b ${v.divider}`}
      style={{ backgroundColor: v.accentHex + "12" }}
    >
      <div className="flex whitespace-nowrap animate-[ticker_30s_linear_infinite] motion-reduce:animate-none">
        {repeated.map((item, index) => (
          <span
            key={`${index}-${item}`}
            aria-hidden={index >= items.length}
            className={`${v.monoFont} text-xs ${v.accentText} uppercase tracking-widest px-8 py-2 flex-shrink-0`}
          >
            ◆ {item}
          </span>
        ))}
      </div>
      <style>{`@keyframes ticker { from { transform: translateX(0) } to { transform: translateX(-50%) } }`}</style>
    </div>
  );
}
