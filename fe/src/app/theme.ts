export type Variant = "neon" | "carbon" | "acid";

export type VariantConfig = {
  label: string;
  tagline: string;
  rootBg: string;
  navBg: string;
  cardBg: string;
  cardBorder: string;
  accentHex: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
  secondaryAccent: string;
  secondaryText: string;
  inputBg: string;
  inputBorder: string;
  rankGold: string;
  rankSilver: string;
  rankBronze: string;
  glowClass: string;
  headingFont: string;
  bodyFont: string;
  monoFont: string;
  btnPrimary: string;
  tagStyle: string;
  divider: string;
  podiumBg1: string;
  podiumBg2: string;
  podiumBg3: string;
};

export const VARIANTS: Record<Variant, VariantConfig> = {
  neon: {
    label: "NEON",
    tagline: "Electrified",
    rootBg: "bg-black",
    navBg: "bg-black border-b border-[#FF006E]/30",
    cardBg: "bg-[#0A0A0A]",
    cardBorder: "border border-[#FF006E]/30 hover:border-[#FF006E]/70",
    accentHex: "#FF006E",
    accentText: "text-[#FF006E]",
    accentBg: "bg-[#FF006E]",
    accentBorder: "border-[#FF006E]",
    secondaryAccent: "#FF4DA6",
    secondaryText: "text-[#FF4DA6]",
    inputBg: "bg-[#0D0D0D] border border-[#FF006E]/30 focus:border-[#FF006E]",
    inputBorder: "border-[#FF006E]/40",
    rankGold: "#FFD700",
    rankSilver: "#C0C0C0",
    rankBronze: "#CD7F32",
    glowClass: "shadow-[0_0_24px_rgba(255,0,110,0.5)]",
    headingFont: "font-['Anton'] tracking-wide uppercase",
    bodyFont: "font-['DM_Sans']",
    monoFont: "font-['JetBrains_Mono']",
    btnPrimary:
      "bg-[#FF006E] text-black font-bold uppercase tracking-widest hover:bg-[#FF4DA6] shadow-[0_0_20px_rgba(255,0,110,0.6)] hover:shadow-[0_0_30px_rgba(255,0,110,0.9)] disabled:opacity-50 disabled:cursor-not-allowed",
    tagStyle:
      "bg-[#FF006E]/10 text-[#FF006E] border border-[#FF006E]/30 font-['JetBrains_Mono'] text-xs uppercase tracking-widest",
    divider: "border-[#FF006E]/20",
    podiumBg1:
      "bg-gradient-to-b from-[#FF006E]/20 to-transparent border-t-2 border-[#FF006E]",
    podiumBg2:
      "bg-gradient-to-b from-[#FF4DA6]/10 to-transparent border-t-2 border-[#FF4DA6]/60",
    podiumBg3: "bg-gradient-to-b from-white/5 to-transparent border-t border-white/20",
  },
  carbon: {
    label: "CARBON",
    tagline: "Industrial",
    rootBg: "bg-[#111111]",
    navBg: "bg-[#0D0D0D] border-b-2 border-[#FF006E]",
    cardBg: "bg-[#1A1A1A]",
    cardBorder: "border-2 border-white/8 hover:border-[#FF006E]/50",
    accentHex: "#FF006E",
    accentText: "text-[#FF006E]",
    accentBg: "bg-[#FF006E]",
    accentBorder: "border-[#FF006E]",
    secondaryAccent: "#FFFFFF",
    secondaryText: "text-white",
    inputBg: "bg-[#222222] border-2 border-white/10 focus:border-[#FF006E]",
    inputBorder: "border-white/15",
    rankGold: "#FFD700",
    rankSilver: "#C0C0C0",
    rankBronze: "#CD7F32",
    glowClass: "shadow-lg",
    headingFont: "font-['Anton'] tracking-wider uppercase",
    bodyFont: "font-['DM_Sans']",
    monoFont: "font-['JetBrains_Mono']",
    btnPrimary:
      "bg-[#FF006E] text-black font-bold uppercase tracking-widest hover:bg-white hover:text-[#FF006E] disabled:opacity-50 disabled:cursor-not-allowed",
    tagStyle:
      "bg-white/5 text-white border border-white/15 font-['JetBrains_Mono'] text-xs uppercase tracking-widest",
    divider: "border-white/8",
    podiumBg1: "bg-[#FF006E]/15 border-t-4 border-[#FF006E]",
    podiumBg2: "bg-white/5 border-t-4 border-white/40",
    podiumBg3: "bg-white/3 border-t-2 border-white/20",
  },
  acid: {
    label: "ACID",
    tagline: "Volatile",
    rootBg: "bg-[#08080C]",
    navBg: "bg-[#08080C] border-b border-[#FFEB00]/40",
    cardBg: "bg-[#0E0E14]",
    cardBorder: "border border-[#FF2D78]/25 hover:border-[#FFEB00]/50",
    accentHex: "#FFEB00",
    accentText: "text-[#FFEB00]",
    accentBg: "bg-[#FFEB00]",
    accentBorder: "border-[#FFEB00]",
    secondaryAccent: "#FF2D78",
    secondaryText: "text-[#FF2D78]",
    inputBg: "bg-[#12121A] border border-[#FF2D78]/30 focus:border-[#FFEB00]",
    inputBorder: "border-[#FFEB00]/30",
    rankGold: "#FFEB00",
    rankSilver: "#FF2D78",
    rankBronze: "#FF8C42",
    glowClass: "shadow-[0_0_20px_rgba(255,235,0,0.3)]",
    headingFont: "font-['Anton'] tracking-wide uppercase italic",
    bodyFont: "font-['DM_Sans']",
    monoFont: "font-['JetBrains_Mono']",
    btnPrimary:
      "bg-[#FFEB00] text-black font-black uppercase tracking-widest italic hover:bg-[#FF2D78] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed",
    tagStyle:
      "bg-[#FFEB00]/10 text-[#FFEB00] border border-[#FFEB00]/30 font-['JetBrains_Mono'] text-xs uppercase tracking-widest",
    divider: "border-[#FF2D78]/20",
    podiumBg1:
      "bg-gradient-to-b from-[#FFEB00]/15 to-transparent border-t-2 border-[#FFEB00]",
    podiumBg2:
      "bg-gradient-to-b from-[#FF2D78]/10 to-transparent border-t-2 border-[#FF2D78]/50",
    podiumBg3:
      "bg-gradient-to-b from-[#FF8C42]/8 to-transparent border-t border-[#FF8C42]/30",
  },
};
