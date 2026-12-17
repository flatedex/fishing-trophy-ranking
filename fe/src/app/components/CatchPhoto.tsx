import { useEffect, useState } from "react";
import { getCatchPhoto, type Catch } from "../api";
import type { VariantConfig } from "../theme";

export function CatchPhoto({
  catch_,
  token,
  v,
}: {
  catch_: Catch;
  token: string;
  v: VariantConfig;
}) {
  const [photoURL, setPhotoURL] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let active = true;
    let objectURL: string | null = null;
    const controller = new AbortController();
    setPhotoURL(null);
    setState("loading");

    getCatchPhoto(token, catch_.id, controller.signal)
      .then((blob) => {
        if (!active) {
          return;
        }
        objectURL = URL.createObjectURL(blob);
        setPhotoURL(objectURL);
        setState("ready");
      })
      .catch(() => {
        if (active) {
          setState("error");
        }
      });

    return () => {
      active = false;
      controller.abort();
      if (objectURL) {
        URL.revokeObjectURL(objectURL);
      }
    };
  }, [catch_.id, token]);

  return (
    <div className="relative h-44 bg-gradient-to-br from-[#25142f] via-[#0d1722] to-black flex items-center justify-center overflow-hidden">
      {photoURL ? (
        <img
          src={photoURL}
          alt={`${catch_.species} caught at ${catch_.location}`}
          className="h-full w-full object-cover"
          onError={() => {
            setPhotoURL(null);
            setState("error");
          }}
        />
      ) : (
        <div className="flex flex-col items-center gap-2">
          <span aria-hidden="true" className="text-6xl opacity-30 select-none">
            🐟
          </span>
          <span className="font-['JetBrains_Mono'] text-[10px] uppercase tracking-widest text-white/35">
            {state === "loading" ? "Loading photo…" : "Photo unavailable"}
          </span>
        </div>
      )}
      <div className={`absolute top-2 right-2 ${v.tagStyle} px-2 py-0.5`}>
        {catch_.species}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `linear-gradient(to top, ${v.accentHex}22, transparent 55%)`,
        }}
      />
    </div>
  );
}
