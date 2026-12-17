import { VARIANTS, type Variant } from "../theme";

export function VariantSelector({
  active,
  onChange,
}: {
  active: Variant;
  onChange: (variant: Variant) => void;
}) {
  return (
    <div
      className="flex items-center gap-0 border border-white/10 overflow-hidden"
      role="group"
      aria-label="Color theme"
    >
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
