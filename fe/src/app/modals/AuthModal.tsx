import { useState, type FormEvent } from "react";
import { Eye, EyeOff, X } from "lucide-react";
import { authenticate, type AuthMode, type AuthSession } from "../api";
import { getErrorMessage } from "../format";
import type { VariantConfig } from "../theme";

export function AuthModal({
  v,
  onClose,
  onAuthenticated,
  initialMode = "login",
}: {
  v: VariantConfig;
  onClose: () => void;
  onAuthenticated: (session: AuthSession) => void;
  initialMode?: AuthMode;
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [showPw, setShowPw] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const close = () => {
    if (!submitting) {
      onClose();
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) {
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const session = await authenticate(mode, {
        nickname: nickname.trim(),
        email: email.trim(),
        password,
      });
      onAuthenticated(session);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className={`relative w-full max-w-md mx-4 ${v.cardBg} ${v.cardBorder} p-0 transition-all`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={`${v.accentBg} px-6 py-4 flex items-center justify-between`}>
          <span id="auth-modal-title" className={`${v.headingFont} text-black text-xl`}>
            {mode === "login" ? "SIGN IN" : "JOIN THE HUNT"}
          </span>
          <button
            type="button"
            onClick={close}
            disabled={submitting}
            aria-label="Close authentication dialog"
            className="text-black/70 hover:text-black transition-colors disabled:opacity-40"
          >
            <X size={20} strokeWidth={3} />
          </button>
        </div>

        <div className={`flex border-b ${v.divider}`}>
          {(["login", "register"] as AuthMode[]).map((tab) => (
            <button
              key={tab}
              type="button"
              disabled={submitting}
              aria-pressed={mode === tab}
              onClick={() => {
                setMode(tab);
                setError("");
              }}
              className={`flex-1 py-3 text-sm font-bold uppercase tracking-widest transition-colors font-['DM_Sans'] disabled:opacity-50 ${
                mode === tab
                  ? `${v.accentText} border-b-2 ${v.accentBorder}`
                  : "text-white/40 hover:text-white/70"
              }`}
            >
              {tab === "login" ? "Login" : "Register"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          {error && (
            <div
              role="alert"
              className="border border-[#FF4D4D]/50 bg-[#FF4D4D]/10 px-3 py-2 text-sm text-[#FFB4B4]"
            >
              {error}
            </div>
          )}
          {mode === "register" && (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="auth-nickname"
                className={`text-xs ${v.monoFont} ${v.accentText} uppercase tracking-widest`}
              >
                Angler Nickname
              </label>
              <input
                id="auth-nickname"
                name="nickname"
                type="text"
                autoComplete="nickname"
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                placeholder="e.g. TrophyHunterX"
                className={`w-full px-4 py-3 ${v.inputBg} text-white outline-none transition-all placeholder:text-white/25 font-['DM_Sans']`}
                required
                maxLength={255}
                disabled={submitting}
              />
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="auth-email"
              className={`text-xs ${v.monoFont} ${v.accentText} uppercase tracking-widest`}
            >
              Email
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="angler@fishing.com"
              className={`w-full px-4 py-3 ${v.inputBg} text-white outline-none transition-all placeholder:text-white/25 font-['DM_Sans']`}
              required
              disabled={submitting}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="auth-password"
              className={`text-xs ${v.monoFont} ${v.accentText} uppercase tracking-widest`}
            >
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                name="password"
                type={showPw ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                minLength={mode === "register" ? 6 : undefined}
                className={`w-full px-4 py-3 pr-12 ${v.inputBg} text-white outline-none transition-all placeholder:text-white/25 font-['DM_Sans']`}
                required
                disabled={submitting}
              />
              <button
                type="button"
                onClick={() => setShowPw((visible) => !visible)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80 transition-colors"
              >
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className={`mt-2 px-6 py-3 ${v.btnPrimary} transition-all duration-200`}
          >
            {submitting
              ? mode === "login"
                ? "Signing in…"
                : "Creating profile…"
              : mode === "login"
                ? "Enter the Water"
                : "Start Fishing"}
          </button>
        </form>
      </div>
    </div>
  );
}
