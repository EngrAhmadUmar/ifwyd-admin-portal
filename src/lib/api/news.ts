import {
  createMockNewsPost,
  getMockNewsPost,
  mockNews,
  NEWS_PER_PAGE,
  updateMockNewsPost,
  type NewsPost,
  type NewsStatus,
} from "@/lib/news-data";
import { apiClient } from "./client";
import { canUseMock, errorMessage, fetchList, type DataSource, type ListResult } from "./fallback";

export type NewsListResult = ListResult<NewsPost>;

export function fetchNews(page = 1, limit = NEWS_PER_PAGE): Promise<NewsListResult> {
  return fetchList("news", "/api/admin/news", page, limit, mockNews);
}

export async function updateNewsStatus(id: string, status: NewsStatus): Promise<void> {
  await apiClient(`/api/admin/news/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function deleteNews(id: string): Promise<void> {
  await apiClient(`/api/admin/news/${id}`, { method: "DELETE" });
}

export type CreateNewsInput = {
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  thumbnailUrl: string | null;
  /** Describes the cover image for screen readers. */
  thumbnailAlt: string;
  /** Press coverage elsewhere; null for an article written here. */
  sourceUrl: string | null;
  galleryUrls: string[];
  /** "2026-12-01" — shown on cards and the article, and orders the news. */
  publishedAt: string;
  body: string;
  status: NewsStatus;
};

export type CreateNewsResult = { post: NewsPost; source: "api" | "mock"; error?: string };

/** Throws on failure unless the dev-only mock fallback applies (see `canUseMock`). */
export async function createNews(input: CreateNewsInput): Promise<CreateNewsResult> {
  try {
    const post = await apiClient<NewsPost>("/api/admin/news", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return { post, source: "api" };
  } catch (error) {
    if (!canUseMock(error)) throw error;
    const message = errorMessage(error, "News API request failed");
    console.warn("[news] Saving locally:", message);
    return { post: createMockNewsPost(input), source: "mock", error: message };
  }
}

export type NewsFetchResult = { post: NewsPost | null; source: DataSource; error?: string };

export async function getNews(id: string): Promise<NewsFetchResult> {
  try {
    const post = await apiClient<NewsPost>(`/api/admin/news/${id}`);
    return { post, source: "api" };
  } catch (error) {
    const message = errorMessage(error, "News API request failed");
    if (!canUseMock(error)) return { post: null, source: "error", error: message };
    console.warn("[news] Using demo data:", message);
    return { post: getMockNewsPost(id), source: "mock", error: message };
  }
}

export type UpdateNewsInput = Partial<CreateNewsInput>;

/** Throws on failure unless the dev-only mock fallback applies (see `canUseMock`). */
export async function updateNews(id: string, input: UpdateNewsInput): Promise<NewsFetchResult> {
  try {
    const post = await apiClient<NewsPost>(`/api/admin/news/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
    return { post, source: "api" };
  } catch (error) {
    if (!canUseMock(error)) throw error;
    const message = errorMessage(error, "News API request failed");
    console.warn("[news] Saving locally:", message);
    return { post: updateMockNewsPost(id, input), source: "mock", error: message };
  }
}
