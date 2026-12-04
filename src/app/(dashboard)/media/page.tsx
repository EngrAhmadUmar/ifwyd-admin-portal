"use client";

import { ApiStatusNote } from "@/components/ui/ApiStatusNote";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { errorMessage, type DataSource } from "@/lib/api/fallback";
import { deleteMedia, fetchMedia, uploadMediaFile } from "@/lib/api/media";
import { prepareImage } from "@/lib/image-upload";
import { ACCEPTED_MEDIA_TYPES, MEDIA_PER_PAGE, mediaKind, type MediaItem } from "@/lib/media-data";
import { resolveMediaUrl } from "@/lib/media-url";
import { Check, FileText, ImageOff, Link2, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

export default function MediaLibraryPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<DataSource | null>(null);
  const [loadError, setLoadError] = useState<string | undefined>();
  const [pendingDelete, setPendingDelete] = useState<MediaItem | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async (pageNum: number) => {
    setLoading(true);
    const result = await fetchMedia(pageNum, MEDIA_PER_PAGE);
    setItems((prev) => (pageNum === 1 ? result.items : [...prev, ...result.items]));
    setTotal(result.total);
    setSource(result.source);
    setLoadError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  async function handleFiles(fileList: FileList | null) {
    const files = Array.from(fileList ?? []);
    if (inputRef.current) inputRef.current.value = "";
    if (files.length === 0) return;

    setActionError(null);
    setUploadErrors([]);
    const errors: string[] = [];
    let uploaded = 0;
    for (const [index, file] of files.entries()) {
      setUploadProgress(files.length > 1 ? `Uploading ${index + 1} of ${files.length}…` : "Uploading…");
      try {
        const prepared = file.type.startsWith("image/") ? await prepareImage(file, "library") : file;
        await uploadMediaFile(prepared, prepared.name);
        uploaded += 1;
      } catch (error) {
        errors.push(`${file.name}: ${errorMessage(error, "Upload failed")}`);
      }
    }
    setUploadProgress(null);
    setUploadErrors(errors);
    if (uploaded > 0) {
      setPage(1);
      await load(1);
    }
  }

  async function handleCopy(item: MediaItem) {
    try {
      await navigator.clipboard.writeText(item.url);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((current) => (current === item.id ? null : current)), 1500);
    } catch {
      setActionError("Couldn't copy the link — your browser blocked clipboard access.");
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setActionError(null);

    if (source !== "mock") {
      try {
        await deleteMedia(target.id);
      } catch (error) {
        // e.g. "This file is still used by News post "…". Replace it there first."
        setActionError(errorMessage(error, "Delete failed"));
        setPendingDelete(null);
        return;
      }
    }

    setItems((prev) => prev.filter((item) => item.id !== target.id));
    setTotal((t) => Math.max(0, t - 1));
    setPendingDelete(null);
  }

  return (
    <div className="mt-3 flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-[600] text-black">Media library</h1>
          <p className="mt-1 text-[15px] font-[400] text-black">
            Images and PDFs used across the website. Photos are resized before upload.
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploadProgress !== null}
            className="flex h-10 items-center gap-1.5 rounded-full bg-ifwyd-brand px-4 text-[14px] font-semibold text-white transition-colors hover:bg-ifwyd-brand-dark disabled:opacity-60"
          >
            <Upload className="h-4 w-4" strokeWidth={2.5} />
            {uploadProgress ?? "Upload files"}
          </button>
          <ApiStatusNote source={source} error={loadError} className="max-w-[220px] text-right text-[10px] font-light text-neutral-500" />
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_MEDIA_TYPES}
          onChange={(event) => handleFiles(event.target.files)}
          className="hidden"
        />
      </div>

      {actionError && <p className="mt-2 shrink-0 text-[12px] font-medium text-red-600">{actionError}</p>}
      {uploadErrors.length > 0 && (
        <div role="alert" className="mt-2 shrink-0 text-[12px] font-medium text-red-600">
          <p>Some files couldn&apos;t be uploaded:</p>
          <ul className="ml-4 list-disc">
            {uploadErrors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 min-h-0 flex-1 overflow-y-auto">
        {loading && items.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-neutral-400">Loading media...</p>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-center text-neutral-400">
            <ImageOff className="h-8 w-8" strokeWidth={1.5} />
            <p className="text-[13px]">{source === "error" ? "Couldn't load the media library." : "No files yet."}</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-[repeat(auto-fill,256px)] gap-5">
              {items.map((item) => {
                const isImage = mediaKind(item) === "image";
                return (
                  <div key={item.id} className="group relative w-[256px]">
                    <a
                      href={resolveMediaUrl(item.url) ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block h-[158px] overflow-hidden rounded-2xl bg-neutral-100"
                    >
                      {isImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={resolveMediaUrl(item.url) ?? ""} alt="" loading="lazy" className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#FDF5FA] text-ifwyd-brand">
                          <FileText className="h-10 w-10" strokeWidth={1.5} />
                          <span className="text-[11px] font-semibold uppercase tracking-wide">PDF</span>
                        </span>
                      )}
                    </a>
                    <p className="mt-2 truncate text-[12px] font-medium text-neutral-800" title={item.filename}>
                      {item.filename}
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      {item.sizeLabel} · {item.uploadedDate}
                    </p>
                    <div className="absolute right-2 top-2 flex gap-1.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => handleCopy(item)}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-neutral-700 shadow-sm hover:bg-white"
                        aria-label={`Copy link to ${item.filename}`}
                        title="Copy link"
                      >
                        {copiedId === item.id ? <Check className="h-4 w-4 text-[#2E7D32]" /> : <Link2 className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(item)}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-neutral-700 shadow-sm hover:bg-red-50 hover:text-red-600"
                        aria-label={`Delete ${item.filename}`}
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={2} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {items.length < total && (
              <div className="py-6 text-center">
                <button
                  type="button"
                  onClick={() => {
                    const next = page + 1;
                    setPage(next);
                    load(next);
                  }}
                  disabled={loading}
                  className="h-9 rounded-lg border border-neutral-300 px-5 text-[14px] text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                >
                  {loading ? "Loading..." : `Load more (${items.length} of ${total})`}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmModal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete this file?"
        description={`"${pendingDelete?.filename ?? ""}" will be removed from the media library. Files still used on the website can't be deleted. This action can't be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
      />
    </div>
  );
}
