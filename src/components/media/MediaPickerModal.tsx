"use client";

import { fetchMedia } from "@/lib/api/media";
import type { DataSource } from "@/lib/api/fallback";
import { MEDIA_PER_PAGE, type MediaItem, type MediaKind } from "@/lib/media-data";
import { resolveMediaUrl } from "@/lib/media-url";
import { FileText, X } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

type MediaPickerModalProps = {
  open: boolean;
  onClose: () => void;
  onSelect: (item: MediaItem) => void;
  /** Which files to offer: images (default) or documents (PDFs). */
  kind?: MediaKind;
};

/** Pick an existing image or document from the Media Library. */
export function MediaPickerModal({ open, onClose, onSelect, kind = "image" }: MediaPickerModalProps) {
  const noun = kind === "image" ? "images" : "documents";
  const titleId = useId();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState<DataSource | null>(null);
  const [error, setError] = useState<string | undefined>();

  const load = useCallback(async (pageNum: number) => {
    setLoading(true);
    const result = await fetchMedia(pageNum, MEDIA_PER_PAGE, kind);
    setItems((prev) => (pageNum === 1 ? result.items : [...prev, ...result.items]));
    setTotal(result.total);
    setSource(result.source);
    setError(result.error);
    setLoading(false);
  }, [kind]);

  useEffect(() => {
    if (!open) return;
    setPage(1);
    load(1);
  }, [open, load]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <button type="button" className="absolute inset-0 bg-black/40" onClick={onClose} aria-label="Close" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[80vh] w-full max-w-[860px] flex-col rounded-2xl bg-white shadow-xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-neutral-200/80 px-6 py-4">
          <h2 id={titleId} className="text-[17px] font-semibold text-neutral-900">
            Choose {kind === "image" ? "an image" : "a document"} from the Media Library
          </h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {source === "error" && error ? (
            <p role="alert" className="py-10 text-center text-[13px] text-red-600">
              Couldn&apos;t load the library: {error}
            </p>
          ) : items.length === 0 && !loading ? (
            <p className="py-10 text-center text-[13px] text-neutral-400">
              No {noun} yet. Upload one, or add some on the Media Library page.
            </p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="group overflow-hidden rounded-xl border border-neutral-200 text-left transition hover:border-ifwyd-brand focus:outline-none focus:ring-2 focus:ring-ifwyd-brand/40"
                >
                  {kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={resolveMediaUrl(item.url) ?? ""} alt="" loading="lazy" className="h-[110px] w-full bg-neutral-100 object-cover" />
                  ) : (
                    <span className="flex h-[110px] w-full items-center justify-center bg-[#FDF5FA] text-ifwyd-brand">
                      <FileText className="h-8 w-8" strokeWidth={1.5} />
                    </span>
                  )}
                  <span className="block truncate px-2 py-1.5 text-[11px] text-neutral-600 group-hover:text-neutral-900">{item.filename}</span>
                </button>
              ))}
            </div>
          )}
          {loading && <p className="py-6 text-center text-[13px] text-neutral-400">Loading...</p>}
        </div>

        {items.length < total && !loading && (
          <div className="shrink-0 border-t border-neutral-200/80 px-6 py-3 text-center">
            <button
              type="button"
              onClick={() => {
                const next = page + 1;
                setPage(next);
                load(next);
              }}
              className="text-[13px] font-medium text-ifwyd-brand hover:text-ifwyd-brand-dark"
            >
              Load more
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
