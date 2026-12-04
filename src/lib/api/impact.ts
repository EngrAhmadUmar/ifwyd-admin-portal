import { getDefaultImpactStats, type ImpactStat } from "@/lib/impact-data";
import { apiClient } from "./client";
import { canUseMock, errorMessage, type DataSource } from "./fallback";

export type ImpactStatsResult = { stats: ImpactStat[]; source: DataSource; error?: string };

/**
 * On "error" the returned figures are placeholders, not the saved ones —
 * the page must not let them be saved back over the real values.
 */
export async function fetchImpactStats(): Promise<ImpactStatsResult> {
  try {
    const data = await apiClient<{ items: ImpactStat[] }>("/api/admin/impact");
    return { stats: data.items, source: "api" };
  } catch (error) {
    const message = errorMessage(error, "Impact API request failed");
    if (!canUseMock(error)) return { stats: getDefaultImpactStats(), source: "error", error: message };
    console.warn("[impact] Using demo data:", message);
    return { stats: getDefaultImpactStats(), source: "mock", error: message };
  }
}

export async function updateImpactStat(stat: Pick<ImpactStat, "id" | "title" | "value" | "label">): Promise<ImpactStat> {
  return apiClient<ImpactStat>(`/api/admin/impact/${stat.id}`, {
    method: "PUT",
    body: JSON.stringify({ title: stat.title, value: stat.value, label: stat.label }),
  });
}
