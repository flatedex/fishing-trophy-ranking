import type { VariantConfig } from "../theme";

export function StatBadge({
  label,
  value,
  v,
}: {
  label: string;
  value: string;
  v: VariantConfig;
}) {
  return (
    <div className={`${v.cardBg} ${v.cardBorder} min-w-0 p-3 transition-all duration-200`}>
      <div className={`${v.monoFont} text-xs ${v.accentText} uppercase tracking-widest mb-1`}>
        {label}
      </div>
      <div className={`${v.headingFont} truncate text-lg text-white`} title={value}>
        {value}
      </div>
    </div>
  );
}
