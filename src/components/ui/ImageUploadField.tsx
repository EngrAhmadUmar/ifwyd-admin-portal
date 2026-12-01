"use client";

import { ACCEPTED_IMAGE_TYPES, readImageAsDataUrl } from "@/lib/image-upload";
import { ImagePlus } from "lucide-react";
import { useRef, useState } from "react";

type ImageUploadFieldProps = {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  kind: "photo" | "logo";
  hint?: string;
};

/** Pick an image, downsize it in the browser, and hand back a data URL (or null when removed). */
export function ImageUploadField({ label, value, onChange, kind, hint }: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      onChange(await readImageAsDataUrl(file, { kind }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "That image couldn't be used.");
    } finally {
      setProcessing(false);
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
          disabled={processing}
          className="flex h-[88px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-dashed border-ifwyd-brand/40 bg-ifwyd-brand/5 text-neutral-500 transition-colors hover:bg-ifwyd-brand/10 disabled:opacity-60"
          aria-label={value ? `Replace ${label.toLowerCase()}` : `Upload ${label.toLowerCase()}`}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className={kind === "logo" ? "h-full w-full object-contain p-2" : "h-full w-full object-cover"} />
          ) : (
            <ImagePlus className="h-5 w-5" strokeWidth={1.5} />
          )}
        </button>
        <div className="text-[12px] text-neutral-500">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={processing}
              className="font-medium text-ifwyd-brand hover:text-ifwyd-brand-dark disabled:opacity-60"
            >
              {processing ? "Processing…" : value ? "Replace" : "Upload"}
            </button>
            {value && !processing && (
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
    </div>
  );
}
