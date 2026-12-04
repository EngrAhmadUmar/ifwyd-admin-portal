"use client";

import { MediaPickerModal } from "@/components/media/MediaPickerModal";
import { errorMessage } from "@/lib/api/fallback";
import { uploadMediaFile } from "@/lib/api/media";
import { ACCEPTED_IMAGE_TYPES, prepareImage, type ImageKind } from "@/lib/image-upload";
import { resolveMediaUrl } from "@/lib/media-url";
import { ImagePlus } from "lucide-react";
import { useRef, useState } from "react";

type ImageUploadFieldProps = {
  label: string;
  /** The image's URL (from the Media Library), or null. */
  value: string | null;
  onChange: (value: string | null) => void;
  /** Sets how the image is resized and previewed: "logo" keeps transparency. */
  kind: Extract<ImageKind, "photo" | "cover" | "logo">;
  hint?: string;
};

/**
 * Pick an image: upload a new one (downsized in the browser, stored in the
 * Media Library) or choose one already there. Hands back the file's URL.
 */
export function ImageUploadField({ label, value, onChange, kind, hint }: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const preview = resolveMediaUrl(value);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const prepared = await prepareImage(file, kind);
      const item = await uploadMediaFile(prepared, prepared.name);
      onChange(item.url);
    } catch (err) {
      setError(`Couldn't upload: ${errorMessage(err, "Upload failed")}`);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="mb-2 block text-[13px] font-medium text-neutral-900">{label}</span>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex h-[88px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-dashed border-ifwyd-brand/40 bg-ifwyd-brand/5 text-neutral-500 transition-colors hover:bg-ifwyd-brand/10 disabled:opacity-60"
          aria-label={value ? `Replace ${label.toLowerCase()}` : `Upload ${label.toLowerCase()}`}
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className={kind === "logo" ? "h-full w-full object-contain p-2" : "h-full w-full object-cover"} />
          ) : (
            <ImagePlus className="h-5 w-5" strokeWidth={1.5} />
          )}
        </button>
        <div className="text-[12px] text-neutral-500">
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="font-medium text-ifwyd-brand hover:text-ifwyd-brand-dark disabled:opacity-60"
            >
              {uploading ? "Uploading…" : value ? "Upload new" : "Upload"}
            </button>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              disabled={uploading}
              className="font-medium text-ifwyd-brand hover:text-ifwyd-brand-dark disabled:opacity-60"
            >
              Choose from library
            </button>
            {value && !uploading && (
              <button type="button" onClick={() => onChange(null)} className="font-medium text-neutral-500 hover:text-red-600">
                Remove
              </button>
            )}
          </div>
          {hint && <p className="mt-1">{hint}</p>}
          {error && <p className="mt-1 font-medium text-red-600">{error}</p>}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES}
        onChange={(event) => handleFile(event.target.files?.[0])}
        className="hidden"
      />
      <MediaPickerModal open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={(item) => onChange(item.url)} />
    </div>
  );
}
