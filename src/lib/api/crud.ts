import { apiClient } from "./client";
import { canUseMock, errorMessage, fetchList, type DataSource, type ListResult } from "./fallback";

export type ItemResult<T> = { item: T | null; source: DataSource; error?: string };
export type SaveResult<T> = { item: T; source: "api" | "mock"; error?: string };

/**
 * List/get/create/update/delete for a simple admin resource at `path`, with
 * the same rules as the other `lib/api/*` modules: reads return `source:
 * "error"` on failure; writes throw unless the dev-only mock fallback applies.
 */
export function createCrudApi<T extends { id: string }, Input extends object>(options: {
  scope: string;
  path: string;
  /** Dev-only demo data, mutated in place by the mock fallback. */
  mock: T[];
  fromInput: (input: Input, id: string) => T;
}) {
  const { scope, path, mock, fromInput } = options;

  return {
    list(page: number, limit: number): Promise<ListResult<T>> {
      return fetchList(scope, path, page, limit, mock);
    },

    async get(id: string): Promise<ItemResult<T>> {
      try {
        return { item: await apiClient<T>(`${path}/${id}`), source: "api" };
      } catch (error) {
        const message = errorMessage(error, `${scope} API request failed`);
        if (!canUseMock(error)) return { item: null, source: "error", error: message };
        console.warn(`[${scope}] Using demo data:`, message);
        return { item: mock.find((entry) => entry.id === id) ?? null, source: "mock", error: message };
      }
    },

    async create(input: Input): Promise<SaveResult<T>> {
      try {
        const item = await apiClient<T>(path, { method: "POST", body: JSON.stringify(input) });
        return { item, source: "api" };
      } catch (error) {
        if (!canUseMock(error)) throw error;
        const message = errorMessage(error, `${scope} API request failed`);
        console.warn(`[${scope}] Saving locally:`, message);
        const item = fromInput(input, `local-${Date.now()}`);
        mock.unshift(item);
        return { item, source: "mock", error: message };
      }
    },

    async update(id: string, input: Partial<Input>): Promise<SaveResult<T>> {
      try {
        const item = await apiClient<T>(`${path}/${id}`, { method: "PUT", body: JSON.stringify(input) });
        return { item, source: "api" };
      } catch (error) {
        if (!canUseMock(error)) throw error;
        const message = errorMessage(error, `${scope} API request failed`);
        console.warn(`[${scope}] Saving locally:`, message);
        const existing = mock.find((entry) => entry.id === id);
        if (!existing) throw error;
        Object.assign(existing, input);
        return { item: existing, source: "mock", error: message };
      }
    },

    async remove(id: string): Promise<void> {
      await apiClient(`${path}/${id}`, { method: "DELETE" });
    },
  };
}
