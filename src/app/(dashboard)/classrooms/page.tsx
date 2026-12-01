"use client";

import { ApiStatusNote } from "@/components/ui/ApiStatusNote";
import type { DataSource } from "@/lib/api/fallback";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { deleteClassroom, fetchClassrooms, updateClassroomStatus } from "@/lib/api/classrooms";
import { CLASSROOMS_PER_PAGE, type Classroom, type ClassroomStatus } from "@/lib/classrooms-data";
import { cn } from "@/lib/utils";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type PendingAction = { type: "activate" | "close" | "delete"; id: string; title: string };

function getModalConfig(action: PendingAction) {
  switch (action.type) {
    case "activate":
      return {
        title: "Activate Classroom",
        description: `Activate "${action.title}"? It will accept new enrollments.`,
        confirmLabel: "Activate",
        danger: false,
      };
    case "close":
      return {
        title: "Close Classroom",
        description: `Close "${action.title}"? It will stop accepting new enrollments.`,
        confirmLabel: "Close",
        danger: false,
      };
    case "delete":
      return {
        title: "Delete this classroom?",
        description: `"${action.title}" will be removed from the website. This action can't be undone.`,
        confirmLabel: "Delete",
        danger: true,
      };
  }
}

const STATUS_STYLES: Record<ClassroomStatus, string> = {
  Active: "bg-[#E8F5E9] text-[#13BE00]",
  Draft: "border border-neutral-300 bg-white text-neutral-400",
  Closed: "bg-[#FFEBEE] text-[#C62828]",
};

function StatusBadge({ status }: { status: ClassroomStatus }) {
  return (
    <span className={cn("inline-flex w-[90px] items-center justify-center rounded-[9px] py-1 text-[11px] font-[500]", STATUS_STYLES[status])}>
      {status}
    </span>
  );
}

const COLUMNS = ["Name", "Subject", "Schedule", "Enrolled", "Status", "Action"] as const;
const COL_GRID = "grid-cols-[1.8fr_1fr_1.3fr_0.9fr_1fr_68px]";

export default function ClassroomsPage() {
  const router = useRouter();
  const [items, setItems] = useState<Classroom[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<DataSource | null>(null);
  const [loadError, setLoadError] = useState<string | undefined>();
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async (pageNum: number) => {
    setLoading(true);
    const result = await fetchClassrooms(pageNum, CLASSROOMS_PER_PAGE);
    setItems(result.items);
    setTotal(result.total);
    setSource(result.source);
    setLoadError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    load(page);
  }, [page, load]);

  const totalPages = Math.max(1, Math.ceil(total / CLASSROOMS_PER_PAGE));

  async function handleConfirm() {
    if (!pendingAction) return;
    const { type, id } = pendingAction;
    setActionError(null);
    const nextStatus: ClassroomStatus = type === "activate" ? "Active" : "Closed";

    if (source !== "mock") {
      try {
        if (type === "delete") {
          await deleteClassroom(id);
        } else {
          await updateClassroomStatus(id, nextStatus);
        }
        await load(page);
      } catch (error) {
        setActionError(error instanceof Error ? error.message : "Action failed");
        setPendingAction(null);
        return;
      }
    } else {
      if (type === "delete") {
        setItems((prev) => prev.filter((item) => item.id !== id));
        setTotal((t) => Math.max(0, t - 1));
      } else {
        setItems((prev) => prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item)));
      }
    }

    setPendingAction(null);
  }

  const modal = pendingAction ? getModalConfig(pendingAction) : null;

  return (
    <div className="flex mt-3 h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-[600] text-black">Classrooms</h1>
          <p className="mt-1 text-[15px] font-[400] text-black">
            Manage classroom programs and enrollment status.
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Link
            href="/classrooms/new"
            className="flex h-10 items-center gap-1.5 rounded-full bg-ifwyd-brand px-4 text-[14px] font-semibold text-white transition-colors hover:bg-ifwyd-brand-dark"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            New Classroom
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
            <p className="py-12 text-center text-[13px] text-neutral-400">Loading classrooms...</p>
          ) : items.length === 0 ? (
            <p className="py-12 text-center text-[13px] text-neutral-400">{source === "error" ? "Couldn't load classrooms." : "No classrooms yet."}</p>
          ) : (
            items.map((classroom) => (
              <div key={classroom.id} className={cn("grid items-center border-b border-neutral-100 px-6 py-3.5 last:border-0 hover:bg-neutral-50/60", COL_GRID)}>
                <span className="truncate pr-4 text-[13px] font-[500] text-black">{classroom.name}</span>
                <span className="text-[13px] font-[400] text-black">{classroom.subject}</span>
                <span className="text-[13px] font-[400] text-black">{classroom.schedule}</span>
                <span className="text-[13px] font-[400] text-black">
                  {classroom.enrolled}/{classroom.capacity}
                </span>
                <div>
                  <StatusBadge status={classroom.status} />
                </div>
                <ActionMenu
                  ariaLabel="Classroom actions"
                  items={[
                    { label: "Edit", onClick: () => router.push(`/classrooms/${classroom.id}/edit`) },
                    {
                      label: classroom.status === "Active" ? "Close" : "Activate",
                      onClick: () =>
                        setPendingAction({
                          type: classroom.status === "Active" ? "close" : "activate",
                          id: classroom.id,
                          title: classroom.name,
                        }),
                    },
                    {
                      label: "Delete",
                      onClick: () => setPendingAction({ type: "delete", id: classroom.id, title: classroom.name }),
                    },
                  ]}
                />
              </div>
            ))
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-neutral-200/80 px-6 py-3.5">
          <span className="text-[13px] font-[400] text-black">
            Showing {items.length} of {total.toLocaleString()} classrooms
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

      {modal && (
        <ConfirmModal
          open
          onClose={() => setPendingAction(null)}
          onConfirm={handleConfirm}
          title={modal.title}
          description={modal.description}
          confirmLabel={modal.confirmLabel}
          cancelLabel="Cancel"
          variant={modal.danger ? "danger" : "default"}
        />
      )}
    </div>
  );
}
