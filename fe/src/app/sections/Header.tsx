import { useState } from "react";
import { Fish, LogOut, Menu, Trophy, Upload, User, X } from "lucide-react";
import type { Variant, VariantConfig } from "../theme";
import { VARIANTS } from "../theme";

export type Page = "leaderboard" | "profile";

function VariantSelector({
  active,
  onChange,
}: {
  active: Variant;
  onChange: (variant: Variant) => void;
}) {
  return (
    <div className="flex items-center gap-0 border border-white/10 overflow-hidden" role="group" aria-label="Color theme">
      {(Object.keys(VARIANTS) as Variant[]).map((variantKey) => {
        const variantConfig = VARIANTS[variantKey];
        const isActive = variantKey === active;
        return (
          <button
            key={variantKey}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(variantKey)}
            className={`px-3 py-1.5 text-xs font-['JetBrains_Mono'] font-bold uppercase tracking-widest transition-all duration-200 ${
              isActive ? "text-black" : "text-white/40 hover:text-white/80"
            }`}
            style={isActive ? { backgroundColor: variantConfig.accentHex } : {}}
          >
            {variantConfig.label}
          </button>
        );
      })}
    </div>
  );
}

export function Header({
  v,
  variant,
  onVariantChange,
  page,
  onPageChange,
  isLoggedIn,
  nickname,
  onOpenAuth,
  onLogout,
  onOpenUpload,
}: {
  v: VariantConfig;
  variant: Variant;
  onVariantChange: (variant: Variant) => void;
  page: Page;
  onPageChange: (page: Page) => void;
  isLoggedIn: boolean;
  nickname: string;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenUpload: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems: { key: Page; label: string; icon: React.ReactNode }[] = [
    { key: "leaderboard", label: "Leaderboard", icon: <Trophy size={14} strokeWidth={2.5} /> },
    { key: "profile", label: "My Profile", icon: <User size={14} strokeWidth={2.5} /> },
  ];

  return (
    <header className={`${v.navBg} sticky top-0 z-40 transition-all duration-300`}>
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex items-center h-14 gap-3 sm:gap-6">
          <button
            type="button"
            onClick={() => onPageChange("leaderboard")}
            className="flex items-center gap-2 flex-shrink-0"
            aria-label="TrophyCast leaderboard"
          >
            <div
              aria-hidden="true"
              className="w-7 h-7 flex items-center justify-center"
              style={{ backgroundColor: v.accentHex }}
            >
              <Fish size={14} fill="black" strokeWidth={0} />
            </div>
            <span className={`${v.headingFont} text-lg text-white hidden md:block`}>
              TROPHY<span style={{ color: v.accentHex }}>CAST</span>
            </span>
          </button>

          <nav aria-label="Primary navigation" className="hidden sm:flex items-center gap-1 flex-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-current={page === item.key ? "page" : undefined}
                onClick={() => onPageChange(item.key)}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm font-['DM_Sans'] font-semibold transition-colors ${
                  page === item.key ? v.accentText : "text-white/50 hover:text-white/80"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            <VariantSelector active={variant} onChange={onVariantChange} />

            {isLoggedIn ? (
              <div className="flex items-center gap-2">
                <span className="hidden lg:block max-w-32 truncate text-xs text-white/50" title={nickname}>
                  {nickname}
                </span>
                <button
                  type="button"
                  onClick={onOpenUpload}
                  className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 ${v.btnPrimary} text-xs transition-all duration-200`}
                >
                  <Upload size={12} strokeWidth={3} /> Log Catch
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="text-white/40 hover:text-white/80 transition-colors p-1"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className={`px-2.5 sm:px-3 py-1.5 ${v.btnPrimary} text-xs transition-all duration-200`}
              >
                Sign In
              </button>
            )}

            <button
              type="button"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              className="sm:hidden text-white/70 hover:text-white transition-colors"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            aria-label="Mobile navigation"
            className={`sm:hidden border-t ${v.divider} py-3 flex flex-col gap-1`}
          >
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onPageChange(item.key);
                  setMenuOpen(false);
                }}
                className={`flex items-center gap-2 px-3 py-2.5 text-sm font-['DM_Sans'] font-semibold transition-colors ${
                  page === item.key ? v.accentText : "text-white/50"
                }`}
              >
                {item.icon} {item.label}
              </button>
            ))}
            {isLoggedIn && (
              <button
                type="button"
                onClick={() => {
                  onOpenUpload();
                  setMenuOpen(false);
                }}
                className={`flex items-center gap-2 px-3 py-2.5 text-sm ${v.accentText} font-['DM_Sans'] font-semibold`}
              >
                <Upload size={14} /> Log a Catch
              </button>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
