"use client";

import { ApiStatusNote } from "@/components/ui/ApiStatusNote";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { errorMessage, type DataSource } from "@/lib/api/fallback";
import { deleteSubscriber, exportSubscribers, fetchSubscribers } from "@/lib/api/newsletter";
import { NEWSLETTER_PER_PAGE, type NewsletterSubscriber } from "@/lib/newsletter-data";
import { cn } from "@/lib/utils";
import { Download, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

const COLUMNS = ["Email", "Subscribed", "Action"] as const;
const COL_GRID = "grid-cols-[3fr_1fr_68px]";

function csvCell(value: string) {
  // Quote every cell; neutralise leading =,+,-,@ so spreadsheets don't treat it as a formula.
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadCsv(subscribers: NewsletterSubscriber[]) {
  const rows = [["Email", "Subscribed"], ...subscribers.map((s) => [s.email, s.subscribedDate])];
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `ifwyd-newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function NewsletterPage() {
  const [items, setItems] = useState<NewsletterSubscriber[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [source, setSource] = useState<DataSource | null>(null);
  const [loadError, setLoadError] = useState<string | undefined>();
  const [pendingDelete, setPendingDelete] = useState<NewsletterSubscriber | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async (pageNum: number) => {
    setLoading(true);
    const result = await fetchSubscribers(pageNum, NEWSLETTER_PER_PAGE);
    setItems(result.items);
    setTotal(result.total);
    setSource(result.source);
    setLoadError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    load(page);
  }, [page, load]);

  const totalPages = Math.max(1, Math.ceil(total / NEWSLETTER_PER_PAGE));

  async function handleExport() {
    setActionError(null);
    setExporting(true);
    try {
      downloadCsv(await exportSubscribers());
    } catch (error) {
      setActionError(`Couldn't export: ${errorMessage(error, "Export failed")}`);
    } finally {
      setExporting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    const { id } = pendingDelete;
    setActionError(null);

    if (source !== "mock") {
      try {
        await deleteSubscriber(id);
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
    <div className="mt-3 flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-[600] text-black">Newsletter</h1>
          <p className="mt-1 text-[15px] font-[400] text-black">
            People who signed up through the website&apos;s newsletter box.
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting || total === 0}
            className="flex h-10 items-center gap-1.5 rounded-full bg-ifwyd-brand px-4 text-[14px] font-semibold text-white transition-colors hover:bg-ifwyd-brand-dark disabled:opacity-60"
          >
            <Download className="h-4 w-4" strokeWidth={2.5} />
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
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
            <p className="py-12 text-center text-[13px] text-neutral-400">Loading subscribers...</p>
          ) : items.length === 0 ? (
            <p className="py-12 text-center text-[13px] text-neutral-400">
              {source === "error" ? "Couldn't load subscribers." : "No subscribers yet."}
            </p>
          ) : (
            items.map((subscriber) => (
              <div key={subscriber.id} className={cn("grid items-center border-b border-neutral-100 px-6 py-3.5 last:border-0 hover:bg-neutral-50/60", COL_GRID)}>
                <span className="truncate pr-4 text-[13px] font-[500] text-black">{subscriber.email}</span>
                <span className="text-[13px] font-[400] text-black">{subscriber.subscribedDate}</span>
                <button
                  type="button"
                  onClick={() => setPendingDelete(subscriber)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-red-50 hover:text-red-600"
                  aria-label={`Remove ${subscriber.email}`}
                >
                  <Trash2 className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-neutral-200/80 px-6 py-3.5">
          <span className="text-[13px] font-[400] text-black">
            Showing {items.length} of {total.toLocaleString()} subscribers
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
        title="Remove this subscriber?"
        description={`${pendingDelete?.email ?? ""} will be removed from the newsletter list. This action can't be undone.`}
        confirmLabel="Remove"
        cancelLabel="Cancel"
        variant="danger"
      />
    </div>
  );
}
