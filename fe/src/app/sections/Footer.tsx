import { Fish } from "lucide-react";
import type { VariantConfig } from "../theme";

export function Footer({ v }: { v: VariantConfig }) {
  return (
    <footer className={`border-t ${v.divider} mt-16`}>
      <div className="max-w-5xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div
            aria-hidden="true"
            className="w-5 h-5 flex items-center justify-center"
            style={{ backgroundColor: v.accentHex }}
          >
            <Fish size={10} fill="black" strokeWidth={0} />
          </div>
          <span className={`${v.headingFont} text-sm text-white`}>
            TROPHY<span style={{ color: v.accentHex }}>CAST</span>
          </span>
        </div>
        <div className={`${v.monoFont} text-xs text-white/35 uppercase tracking-widest text-center`}>
          © {new Date().getFullYear()} TrophyCast · Standings from the live API
        </div>
      </div>
    </footer>
  );
}
