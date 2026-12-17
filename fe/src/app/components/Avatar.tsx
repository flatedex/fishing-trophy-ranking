import { avatarColor, getInitials } from "../format";

export function Avatar({
  nickname,
  size = "md",
}: {
  nickname: string;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const sizes = {
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-14 h-14 text-lg",
    xl: "w-20 h-20 text-2xl",
  };
  return (
    <div
      aria-hidden="true"
      className={`${sizes[size]} flex items-center justify-center font-['Anton'] font-black text-black flex-shrink-0`}
      style={{ backgroundColor: avatarColor(nickname) }}
    >
      {getInitials(nickname)}
    </div>
  );
}
