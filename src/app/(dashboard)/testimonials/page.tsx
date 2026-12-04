"use client";

import { ActionMenu } from "@/components/ui/ActionMenu";
import { ApiStatusNote } from "@/components/ui/ApiStatusNote";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { errorMessage, type DataSource } from "@/lib/api/fallback";
import { testimonialsApi } from "@/lib/api/testimonials";
import { resolveMediaUrl } from "@/lib/media-url";
import { TESTIMONIALS_PER_PAGE, type Testimonial } from "@/lib/testimonials-data";
import { cn } from "@/lib/utils";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

const COLUMNS = ["Person", "Quote", "Shown as", "Action"] as const;
const COL_GRID = "grid-cols-[1.4fr_2.4fr_1fr_68px]";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function TestimonialsPage() {
  const router = useRouter();
  const [items, setItems] = useState<Testimonial[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<DataSource | null>(null);
  const [loadError, setLoadError] = useState<string | undefined>();
  const [pendingDelete, setPendingDelete] = useState<Testimonial | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async (pageNum: number) => {
    setLoading(true);
    const result = await testimonialsApi.list(pageNum, TESTIMONIALS_PER_PAGE);
    setItems(result.items);
    setTotal(result.total);
    setSource(result.source);
    setLoadError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    load(page);
  }, [page, load]);

  const totalPages = Math.max(1, Math.ceil(total / TESTIMONIALS_PER_PAGE));

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    const { id } = pendingDelete;
    setActionError(null);
    if (source !== "mock") {
      try {
        await testimonialsApi.remove(id);
        await load(page);
      } catch (error) {
        setActionError(errorMessage(error, "Delete failed"));
      }
    } else {
      setItems((prev) => prev.filter((item) => item.id !== id));
      setTotal((t) => Math.max(0, t - 1));
    }
    setPendingDelete(null);
  }

  return (
    <div className="mt-3 flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-[600] text-black">Stories</h1>
          <p className="mt-1 text-[15px] font-[400] text-black">
            Testimonials on the website&apos;s Our Impact page. Feature one to show it as the “Story of Change”.
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Link
            href="/testimonials/new"
            className="flex h-10 items-center gap-1.5 rounded-full bg-ifwyd-brand px-4 text-[14px] font-semibold text-white transition-colors hover:bg-ifwyd-brand-dark"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            New Story
          </Link>
          <ApiStatusNote source={source} error={loadError} className="max-w-[220px] text-right text-[10px] font-light text-neutral-500" />
        </div>
      </div>

      {actionError && <p className="mt-2 text-[12px] font-medium text-red-600">{actionError}</p>}

      <div className="mt-5 flex min-h-0 flex-1 flex-col rounded-[10px] border border-neutral-200/80 bg-white shadow-sm">
        <div className={cn("grid shrink-0 items-center border-b border-neutral-200/80 bg-[#F9F9F9] px-6 py-3.5", COL_GRID)}>
          {COLUMNS.map((col) => (
            <span key={col} className="text-[13px] font-semibold text-black">
              {col}
            </span>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {loading ? (
            <p className="py-12 text-center text-[13px] text-neutral-400">Loading stories...</p>
          ) : items.length === 0 ? (
            <p className="py-12 text-center text-[13px] text-neutral-400">
              {source === "error"
                ? "Couldn't load stories."
                : "No stories yet. Until you add some, the Our Impact page hides its testimonials and Story of Change."}
            </p>
          ) : (
            items.map((item) => (
              <div key={item.id} className={cn("grid items-center border-b border-neutral-100 px-6 py-3 last:border-0 hover:bg-neutral-50/60", COL_GRID)}>
                <span className="flex min-w-0 items-center gap-3 pr-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ifwyd-brand/10 text-[12px] font-semibold text-ifwyd-brand">
                    {item.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={resolveMediaUrl(item.photoUrl) ?? ""} alt="" className="h-full w-full object-cover" />
                    ) : (
                      initials(item.name)
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-[500] text-black">{item.name}</span>
                    <span className="block truncate text-[12px] text-neutral-500">{item.role}</span>
                  </span>
                </span>
                <span className="truncate pr-4 text-[13px] text-neutral-700">“{item.quote}”</span>
                <span className="text-[13px] text-black">
                  {item.featured ? (
                    <span className="rounded-[9px] bg-ifwyd-brand/10 px-2.5 py-1 text-[11px] font-medium text-ifwyd-brand">Story of Change</span>
                  ) : (
                    "Testimonial"
                  )}
                </span>
                <ActionMenu
                  ariaLabel="Story actions"
                  items={[
                    { label: "Edit", onClick: () => router.push(`/testimonials/${item.id}/edit`) },
                    { label: "Delete", onClick: () => setPendingDelete(item) },
                  ]}
                />
              </div>
            ))
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-neutral-200/80 px-6 py-3.5">
          <span className="text-[13px] font-[400] text-black">
            Showing {items.length} of {total.toLocaleString()} stories
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="h-9 rounded-lg border border-neutral-300 px-5 text-[14px] font-[400] text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
              className="h-9 rounded-lg bg-neutral-900 px-5 text-[14px] font-[400] text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Remove this story?"
        description={`The story from "${pendingDelete?.name ?? ""}" will be removed from the website. This action can't be undone.`}
        confirmLabel="Remove"
        cancelLabel="Cancel"
        variant="danger"
      />
    </div>
  );
}
