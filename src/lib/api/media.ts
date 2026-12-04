import { createMockMediaItem, mockMedia, MEDIA_PER_PAGE, mediaKind, type MediaItem, type MediaKind } from "@/lib/media-data";
import { apiClient } from "./client";
import { canUseMock, errorMessage, fetchList, type ListResult } from "./fallback";

export type MediaListResult = ListResult<MediaItem>;

/** Library listing; `kind` narrows it to images or documents (PDFs). */
export function fetchMedia(page = 1, limit = MEDIA_PER_PAGE, kind?: MediaKind): Promise<MediaListResult> {
  const mock = kind ? mockMedia.filter((item) => mediaKind(item) === kind) : mockMedia;
  return fetchList("media", kind ? `/api/admin/media?kind=${kind}` : "/api/admin/media", page, limit, mock);
}

/** Throws if the file is in use on the website (the message lists where). */
export async function deleteMedia(id: string): Promise<void> {
  await apiClient(`/api/admin/media/${id}`, { method: "DELETE" });
}

/**
 * Uploads one file to the Media Library and returns it (its `url` is what
 * forms store). Throws on failure unless the dev-only mock fallback applies.
 */
export async function uploadMediaFile(file: Blob, filename: string): Promise<MediaItem> {
  const form = new FormData();
  form.append("file", file, filename);
  try {
    return await apiClient<MediaItem>("/api/admin/media", { method: "POST", body: form });
  } catch (error) {
    if (!canUseMock(error)) throw error;
    console.warn("[media] Keeping upload in this browser only:", errorMessage(error, "Media API request failed"));
    return createMockMediaItem({
      filename,
      url: URL.createObjectURL(file),
      sizeBytes: file.size,
      contentType: file.type || "application/octet-stream",
    });
  }
}
