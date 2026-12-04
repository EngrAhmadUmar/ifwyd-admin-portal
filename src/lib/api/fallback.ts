import { ApiError, apiClient } from "./client";

/**
 * Where a page's data came from:
 * - "api":   the backend.
 * - "mock":  demo data (development only, backend unreachable).
 * - "error": the request failed and nothing was substituted — show the error.
 */
export type DataSource = "api" | "mock" | "error";

export type ListResult<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  source: DataSource;
  error?: string;
};

export function errorMessage(error: unknown, fallback = "Request failed"): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/**
 * Mock data is a convenience for working on the portal without a backend.
 * It is never used in production builds, and never when the backend actually
 * answered (validation error, 404, ...) — those must reach the user instead of
 * being masked by demo data or a fake "saved locally".
 */
export function canUseMock(error: unknown): boolean {
  if (process.env.NODE_ENV !== "development") return false;
  return !(error instanceof ApiError && error.fromBackend);
}

/** GET a paginated admin list, falling back to `mockItems` only when `canUseMock` allows it. */
export async function fetchList<T>(
  scope: string,
  path: string,
  page: number,
  limit: number,
  mockItems: T[],
): Promise<ListResult<T>> {
  try {
    const separator = path.includes("?") ? "&" : "?";
    const data = await apiClient<{ items: T[]; total: number; page: number; limit: number }>(
      `${path}${separator}page=${page}&limit=${limit}`,
    );
    return { ...data, source: "api" };
  } catch (error) {
    const message = errorMessage(error, `${scope} API request failed`);
    if (!canUseMock(error)) {
      return { items: [], total: 0, page, limit, source: "error", error: message };
    }
    console.warn(`[${scope}] Using demo data:`, message);
    const start = (page - 1) * limit;
    return {
      items: mockItems.slice(start, start + limit),
      total: mockItems.length,
      page,
      limit,
      source: "mock",
      error: message,
    };
  }
}
