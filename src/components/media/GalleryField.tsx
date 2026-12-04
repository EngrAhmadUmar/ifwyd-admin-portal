"use client";

import { MediaPickerModal } from "@/components/media/MediaPickerModal";
import { errorMessage } from "@/lib/api/fallback";
import { uploadMediaFile } from "@/lib/api/media";
import { ACCEPTED_IMAGE_TYPES, prepareImage } from "@/lib/image-upload";
import { resolveMediaUrl } from "@/lib/media-url";
import { ChevronLeft, ChevronRight, ImagePlus, X } from "lucide-react";
import { useRef, useState } from "react";

/** Must match ifwyd-api project_service.MAX_GALLERY_IMAGES. */
export const MAX_GALLERY_IMAGES = 24;

type GalleryFieldProps = {
  label: string;
  /** Image URLs (from the Media Library), in display order. */
  value: string[];
  onChange: (value: string[]) => void;
  hint?: string;
};

/**
 * A list of photos: upload several at once (downsized in the browser and stored
 * in the Media Library) or pick from the library, then reorder or remove them.
 */
export function GalleryField({ label, value, onChange, hint }: GalleryFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const room = MAX_GALLERY_IMAGES - value.length;

  async function handleFiles(fileList: FileList | null) {
    const files = Array.from(fileList ?? []);
    if (inputRef.current) inputRef.current.value = "";
    if (files.length === 0) return;

    const accepted = files.slice(0, Math.max(0, room));
    const problems: string[] =
      files.length > accepted.length
        ? [`Only ${MAX_GALLERY_IMAGES} photos fit in a gallery — ${files.length - accepted.length} weren't added.`]
        : [];
    const added: string[] = [];
    for (const [index, file] of accepted.entries()) {
      setProgress(accepted.length > 1 ? `Uploading ${index + 1} of ${accepted.length}…` : "Uploading…");
      try {
        const prepared = await prepareImage(file, "cover");
        const item = await uploadMediaFile(prepared, prepared.name);
        added.push(item.url);
      } catch (error) {
        problems.push(`${file.name}: ${errorMessage(error, "Upload failed")}`);
      }
    }
    setProgress(null);
    setErrors(problems);
    if (added.length) onChange([...value, ...added]);
  }

  function move(index: number, by: -1 | 1) {
    const target = index + by;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  const busy = progress !== null;

  return (
    <div>
      <span className="mb-2 block text-[12px] font-medium text-neutral-900">
        {label} <span className="font-normal text-neutral-500">({value.length}/{MAX_GALLERY_IMAGES})</span>
      </span>

      {value.length > 0 && (
        <ul className="mb-3 grid list-none grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-3 p-0">
          {value.map((url, index) => (
            <li key={`${url}-${index}`} className="group relative aspect-[225/205] overflow-hidden rounded-[10px] bg-neutral-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={resolveMediaUrl(url) ?? ""} alt={`Gallery photo ${index + 1}`} className="h-full w-full object-cover" />
              <span className="absolute left-1.5 top-1.5 rounded-md bg-black/55 px-1.5 text-[11px] font-medium text-white">{index + 1}</span>
              <button
                type="button"
                onClick={() => onChange(value.filter((_, i) => i !== index))}
                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-neutral-700 shadow-sm hover:bg-red-50 hover:text-red-600"
                aria-label={`Remove photo ${index + 1}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
              <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-neutral-700 shadow-sm disabled:invisible"
                  aria-label={`Move photo ${index + 1} earlier`}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === value.length - 1}
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-neutral-700 shadow-sm disabled:invisible"
                  aria-label={`Move photo ${index + 1} later`}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy || room <= 0}
          className="inline-flex items-center gap-1.5 font-medium text-ifwyd-brand hover:text-ifwyd-brand-dark disabled:opacity-50"
        >
          <ImagePlus className="h-4 w-4" strokeWidth={1.75} />
          {progress ?? "Upload photos"}
        </button>
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          disabled={busy || room <= 0}
          className="font-medium text-ifwyd-brand hover:text-ifwyd-brand-dark disabled:opacity-50"
        >
          Choose from library
        </button>
        {value.length > 0 && !busy && (
          <button type="button" onClick={() => onChange([])} className="font-medium text-neutral-500 hover:text-red-600">
            Remove all
          </button>
        )}
      </div>
      {hint && <p className="mt-1 text-[12px] text-neutral-500">{hint}</p>}
      {errors.length > 0 && (
        <ul role="alert" className="mt-1 list-none p-0 text-[12px] font-medium text-red-600">
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED_IMAGE_TYPES}
        onChange={(event) => handleFiles(event.target.files)}
        className="hidden"
      />
      <MediaPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(item) => {
          if (!value.includes(item.url) && value.length < MAX_GALLERY_IMAGES) onChange([...value, item.url]);
        }}
      />
    </div>
  );
}
