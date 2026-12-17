import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Camera, X } from "lucide-react";
import { uploadCatch, type Catch } from "../api";
import { formatWeight, getErrorMessage } from "../format";
import type { VariantConfig } from "../theme";

const MAX_PHOTO_BYTES = 20 << 20;

export function UploadModal({
  v,
  token,
  onClose,
  onUploaded,
}: {
  v: VariantConfig;
  token: string;
  onClose: () => void;
  onUploaded: (catch_: Catch) => void;
}) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [location, setLocation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Catch | null>(null);

  useEffect(() => {
    if (!photo) {
      setPreview(null);
      return;
    }
    const objectURL = URL.createObjectURL(photo);
    setPreview(objectURL);
    return () => URL.revokeObjectURL(objectURL);
  }, [photo]);

  const close = () => {
    if (!submitting) {
      onClose();
    }
  };

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    setError("");
    setPhoto(selected);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) {
      return;
    }
    setError("");
    if (!photo) {
      setError("Choose a fish photo first.");
      return;
    }
    if (photo.size > MAX_PHOTO_BYTES) {
      setError("Photo must be 20 MB or smaller.");
      return;
    }
    if (!location.trim()) {
      setError("Add where you caught the fish.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await uploadCatch(token, {
        photo,
        location: location.trim(),
      });
      setResult(created);
      onUploaded(created);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm overflow-y-auto py-6"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-modal-title"
        className={`relative w-full max-w-lg mx-4 ${v.cardBg} ${v.cardBorder} transition-all`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={`${v.accentBg} px-6 py-4 flex items-center justify-between`}>
          <span id="upload-modal-title" className={`${v.headingFont} text-black text-xl`}>
            LOG A CATCH
          </span>
          <button
            type="button"
            onClick={close}
            disabled={submitting}
            aria-label="Close catch upload"
            className="text-black/70 hover:text-black transition-colors disabled:opacity-40"
          >
            <X size={20} strokeWidth={3} />
          </button>
        </div>

        {result ? (
          <div className="p-8 flex flex-col items-center gap-4 text-center">
            <div aria-hidden="true" className={`text-5xl ${v.accentText}`}>
              🎣
            </div>
            <h2 className={`${v.headingFont} text-2xl text-white`}>CATCH LOGGED!</h2>
            <p className="text-sm text-white/60 font-['DM_Sans']">
              The classifier recorded a {result.species} at {result.location}.
            </p>
            <div className="grid w-full grid-cols-3 gap-2">
              <div className={`${v.cardBg} border ${v.divider} p-3`}>
                <div className={`${v.monoFont} text-[10px] ${v.accentText} uppercase tracking-widest`}>
                  Species
                </div>
                <div className="mt-1 truncate text-sm font-semibold text-white" title={result.species}>
                  {result.species}
                </div>
              </div>
              <div className={`${v.cardBg} border ${v.divider} p-3`}>
                <div className={`${v.monoFont} text-[10px] ${v.accentText} uppercase tracking-widest`}>
                  Weight
                </div>
                <div className="mt-1 text-sm font-semibold text-white">
                  {formatWeight(result.weight_kg)} kg
                </div>
              </div>
              <div className={`${v.cardBg} border ${v.divider} p-3`}>
                <div className={`${v.monoFont} text-[10px] ${v.accentText} uppercase tracking-widest`}>
                  Length
                </div>
                <div className="mt-1 text-sm font-semibold text-white">
                  {result.length_cm === null ? "—" : `${result.length_cm} cm`}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className={`mt-2 px-8 py-3 ${v.btnPrimary} transition-all duration-200`}
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
            {error && (
              <div
                role="alert"
                className="border border-[#FF4D4D]/50 bg-[#FF4D4D]/10 px-3 py-2 text-sm text-[#FFB4B4]"
              >
                {error}
              </div>
            )}
            <label
              htmlFor="catch-photo"
              className={`relative overflow-hidden border-2 border-dashed ${v.accentBorder} ${v.cardBg} h-40 flex flex-col items-center justify-center gap-2 cursor-pointer hover:opacity-90 transition-opacity`}
              style={{ borderColor: v.accentHex + "55" }}
            >
              {preview ? (
                <img src={preview} alt="Selected catch preview" className="h-full w-full object-cover" />
              ) : (
                <>
                  <Camera size={28} style={{ color: v.accentHex }} strokeWidth={1.5} />
                  <span className={`text-sm ${v.accentText} font-['DM_Sans']`}>
                    Choose fish photo
                  </span>
                  <span className="text-xs text-white/40 font-['DM_Sans']">
                    JPG, PNG or WEBP — max 20 MB
                  </span>
                </>
              )}
              <input
                id="catch-photo"
                name="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFile}
                disabled={submitting}
                className="sr-only"
              />
            </label>
            {photo && (
              <div className="-mt-2 truncate text-xs text-white/50" title={photo.name}>
                Selected: {photo.name}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="catch-location"
                className={`text-xs ${v.monoFont} ${v.accentText} uppercase tracking-widest`}
              >
                Location *
              </label>
              <input
                id="catch-location"
                name="location"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="e.g. Lake Huron, ON"
                className={`w-full px-4 py-2.5 ${v.inputBg} text-white outline-none transition-all placeholder:text-white/25 font-['DM_Sans'] text-sm`}
                required
                maxLength={255}
                disabled={submitting}
              />
            </div>

            <p className="text-xs leading-relaxed text-white/45 font-['DM_Sans']">
              The image classifier estimates the species, weight and length from your photo.
              Your catch joins the live leaderboard after it is saved.
            </p>

            <button
              type="submit"
              disabled={submitting}
              className={`mt-1 px-6 py-3 ${v.btnPrimary} transition-all duration-200`}
            >
              {submitting ? "Reading photo…" : "Submit Catch"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
