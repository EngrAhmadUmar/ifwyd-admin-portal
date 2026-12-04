"use client";

import { ApiStatusNote } from "@/components/ui/ApiStatusNote";
import type { DataSource } from "@/lib/api/fallback";
import { errorMessage } from "@/lib/api/fallback";
import { fetchImpactStats, updateImpactStat } from "@/lib/api/impact";
import type { ImpactStat } from "@/lib/impact-data";
import { useCallback, useEffect, useMemo, useState } from "react";

const inputClass =
  "h-[42px] w-full rounded-[10px] bg-[#F5F5F5] px-3 text-[14px] text-neutral-900 outline-none focus:ring-2 focus:ring-ifwyd-brand/20";

function changed(a: ImpactStat, b: ImpactStat | undefined) {
  return !b || a.value !== b.value || a.label !== b.label || a.title !== b.title;
}

export default function ImpactPage() {
  const [stats, setStats] = useState<ImpactStat[]>([]);
  const [saved, setSaved] = useState<ImpactStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [source, setSource] = useState<DataSource | null>(null);
  const [loadError, setLoadError] = useState<string | undefined>();
  const [actionError, setActionError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await fetchImpactStats();
    setStats(result.stats);
    setSaved(result.stats);
    setSource(result.source);
    setLoadError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sections = useMemo(() => {
    const groups = new Map<string, ImpactStat[]>();
    for (const stat of stats) groups.set(stat.sectionLabel, [...(groups.get(stat.sectionLabel) ?? []), stat]);
    return [...groups.entries()];
  }, [stats]);

  const savedById = useMemo(() => new Map(saved.map((stat) => [stat.id, stat])), [saved]);
  const dirty = stats.filter((stat) => changed(stat, savedById.get(stat.id)));

  function update(id: string, field: "value" | "label" | "title", value: string) {
    setSaveSuccess(false);
    setStats((current) => current.map((stat) => (stat.id === id ? { ...stat, [field]: value } : stat)));
  }

  async function handleSave() {
    setActionError(null);
    setSaveSuccess(false);
    setSaving(true);

    if (source !== "mock") {
      const failures: string[] = [];
      const updated = new Map<string, ImpactStat>();
      for (const stat of dirty) {
        try {
          updated.set(stat.id, await updateImpactStat(stat));
        } catch (error) {
          failures.push(`${stat.sectionLabel} #${stat.position}: ${errorMessage(error, "Save failed")}`);
        }
      }
      setSaved((current) => current.map((stat) => updated.get(stat.id) ?? stat));
      if (failures.length) setActionError(`Some figures weren't saved — ${failures.join("; ")}`);
      else setSaveSuccess(true);
    } else {
      setSaved(stats);
      setSaveSuccess(true);
    }
    setSaving(false);
  }

  return (
    <div className="mt-3 flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold text-neutral-900">Impact Numbers</h1>
          <p className="mt-1 text-[15px] font-normal text-neutral-900">
            The figures shown on the website. Clear a figure to hide that slot. Changes appear within about a minute.
          </p>
        </div>
        <ApiStatusNote source={source} error={loadError} className="max-w-[220px] shrink-0 text-right text-[10px] font-light text-neutral-500" />
      </div>

      {actionError && <p className="mt-2 shrink-0 text-[12px] font-medium text-red-600">{actionError}</p>}
      {saveSuccess && <p className="mt-2 shrink-0 text-[12px] font-medium text-[#2E7D32]">Impact numbers saved.</p>}

      <div className="mt-6 min-h-0 flex-1 overflow-y-auto rounded-[10px] border border-neutral-200/80 bg-white shadow-sm">
        {loading ? (
          <p className="py-16 text-center text-[13px] text-neutral-400">Loading impact numbers...</p>
        ) : (
          <div className="px-6 py-6">
            {sections.map(([sectionLabel, items], index) => (
              <section key={sectionLabel} className={index > 0 ? "mt-8 border-t border-neutral-200/80 pt-6" : ""}>
                <h2 className="mb-4 text-[15px] font-semibold text-neutral-900">{sectionLabel}</h2>
                <div className="space-y-3">
                  {items.map((stat) => (
                    <div
                      key={stat.id}
                      className={`grid items-end gap-3 ${stat.section === "outcome" ? "grid-cols-[1.1fr_0.8fr_2.4fr]" : "grid-cols-[0.8fr_3.5fr]"}`}
                    >
                      {stat.section === "outcome" && (
                        <label className="block">
                          <span className="mb-1 block text-[12px] text-neutral-500">Focus area</span>
                          <input className={inputClass} value={stat.title} onChange={(e) => update(stat.id, "title", e.target.value)} />
                        </label>
                      )}
                      <label className="block">
                        <span className="mb-1 block text-[12px] text-neutral-500">Figure</span>
                        <input
                          className={inputClass}
                          value={stat.value}
                          placeholder="(hidden)"
                          maxLength={20}
                          onChange={(e) => update(stat.id, "value", e.target.value)}
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-[12px] text-neutral-500">Description</span>
                        <input
                          className={inputClass}
                          value={stat.label}
                          maxLength={200}
                          onChange={(e) => update(stat.id, "label", e.target.value)}
                        />
                      </label>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <div className="mt-5 flex shrink-0 items-center justify-end gap-4">
        {dirty.length > 0 && <span className="text-[13px] text-neutral-500">{dirty.length} unsaved change(s)</span>}
        <button
          type="button"
          onClick={handleSave}
          // After a failed load these are placeholder figures — never save them over the real values.
          disabled={saving || loading || dirty.length === 0 || source === "error"}
          className="h-[52px] rounded-full bg-black px-8 text-[15px] font-medium text-white transition-colors hover:bg-neutral-900 disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
