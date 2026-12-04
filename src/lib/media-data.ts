export type MediaKind = "image" | "document";

export type MediaItem = {
  id: string;
  filename: string;
  /** Public URL — what news posts, team members, partners etc. store. */
  url: string;
  uploadedDate: string;
  sizeLabel: string;
  sizeBytes?: number;
  contentType?: string;
  kind?: MediaKind;
};

export const MEDIA_PER_PAGE = 24;

/** PNG/JPEG/WebP/GIF images and PDFs — the backend checks the real file content too. */
export const ACCEPTED_MEDIA_TYPES = "image/png,image/jpeg,image/webp,image/gif,application/pdf";

export function mediaKind(item: Pick<MediaItem, "kind" | "contentType" | "filename">): MediaKind {
  if (item.kind) return item.kind;
  if (item.contentType) return item.contentType.startsWith("image/") ? "image" : "document";
  return /\.pdf$/i.test(item.filename) ? "document" : "image";
}

export function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatToday(): string {
  return new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** Adds a media item to the in-memory mock library (dev-only, backend unreachable). */
export function createMockMediaItem(input: { filename: string; url: string; sizeBytes: number; contentType: string }): MediaItem {
  const item: MediaItem = {
    id: `local-${Date.now()}`,
    filename: input.filename,
    url: input.url,
    uploadedDate: formatToday(),
    sizeLabel: formatBytes(input.sizeBytes),
    sizeBytes: input.sizeBytes,
    contentType: input.contentType,
    kind: input.contentType.startsWith("image/") ? "image" : "document",
  };
  mockMedia.unshift(item);
  return item;
}

export const mockMedia: MediaItem[] = [
  { id: "1", filename: "skill-acquisition-cohort.jpg", url: "https://picsum.photos/seed/ifwyd-media-1/400/400", uploadedDate: "Aug 5, 2026", sizeLabel: "240 KB" },
  { id: "2", filename: "food-drive-bauchi.jpg", url: "https://picsum.photos/seed/ifwyd-media-2/400/400", uploadedDate: "Aug 2, 2026", sizeLabel: "310 KB" },
  { id: "3", filename: "16-days-activism-rally.jpg", url: "https://picsum.photos/seed/ifwyd-media-3/400/400", uploadedDate: "Jul 28, 2026", sizeLabel: "198 KB" },
  { id: "4", filename: "classroom-digital-literacy.jpg", url: "https://picsum.photos/seed/ifwyd-media-4/400/400", uploadedDate: "Jul 20, 2026", sizeLabel: "275 KB" },
  { id: "5", filename: "vapp-bill-stakeholders.jpg", url: "https://picsum.photos/seed/ifwyd-media-5/400/400", uploadedDate: "Jul 12, 2026", sizeLabel: "212 KB" },
  { id: "6", filename: "girls-in-stem-club.jpg", url: "https://picsum.photos/seed/ifwyd-media-6/400/400", uploadedDate: "Jun 30, 2026", sizeLabel: "260 KB" },
];
