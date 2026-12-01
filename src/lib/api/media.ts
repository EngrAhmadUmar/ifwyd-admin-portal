import { createMockMediaItem, mockMedia, MEDIA_PER_PAGE, type MediaItem } from "@/lib/media-data";
import { apiClient } from "./client";
import { canUseMock, errorMessage, fetchList, type ListResult } from "./fallback";

export type MediaListResult = ListResult<MediaItem>;

export function fetchMedia(page = 1, limit = MEDIA_PER_PAGE): Promise<MediaListResult> {
  return fetchList("media", "/api/admin/media", page, limit, mockMedia);
}

export async function deleteMedia(id: string): Promise<void> {
  await apiClient(`/api/admin/media/${id}`, { method: "DELETE" });
}

export type UploadMediaInput = { filename: string; dataUrl: string; sizeLabel: string };
export type UploadMediaResult = { item: MediaItem; source: "api" | "mock"; error?: string };

/** Throws on failure unless the dev-only mock fallback applies (see `canUseMock`). */
export async function uploadMedia(input: UploadMediaInput): Promise<UploadMediaResult> {
  try {
    const item = await apiClient<MediaItem>("/api/admin/media", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return { item, source: "api" };
  } catch (error) {
    if (!canUseMock(error)) throw error;
    const message = errorMessage(error, "Media API request failed");
    console.warn("[media] Saving locally:", message);
    return {
      item: createMockMediaItem({ filename: input.filename, url: input.dataUrl, sizeLabel: input.sizeLabel }),
      source: "mock",
      error: message,
    };
  }
}
