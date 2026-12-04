import { getContentStats, getMockContentItems, type ContentItem, type ContentStat } from "@/lib/dashboard-data";
import { apiClient } from "./client";
import { canUseMock, errorMessage, type DataSource } from "./fallback";

export type DashboardView = {
  stats: ContentStat[];
  items: ContentItem[];
};

export type DashboardFetchResult = {
  data: DashboardView;
  source: DataSource;
  error?: string;
};

export async function fetchDashboard(): Promise<DashboardFetchResult> {
  try {
    const data = await apiClient<DashboardView>("/api/admin/dashboard/overview");
    return { data, source: "api" };
  } catch (error) {
    const message = errorMessage(error, "Dashboard API request failed");
    if (!canUseMock(error)) {
      return { data: { stats: getContentStats([]), items: [] }, source: "error", error: message };
    }
    console.warn("[dashboard] Using demo data:", message);
    const items = getMockContentItems();
    return { data: { stats: getContentStats(items), items }, source: "mock", error: message };
  }
}
