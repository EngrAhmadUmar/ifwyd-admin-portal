import { getDefaultContentSections, type ContentSection } from "@/lib/content-data";
import { apiClient } from "./client";
import { canUseMock, errorMessage, type DataSource } from "./fallback";

export type ContentSectionsResult = {
  sections: ContentSection[];
  source: DataSource;
  error?: string;
};

/**
 * On "error" the returned sections are placeholders, not the saved copy —
 * the page must not let them be saved back over the real values.
 */
export async function fetchContentSections(): Promise<ContentSectionsResult> {
  try {
    const data = await apiClient<{ items: ContentSection[] }>("/api/admin/content");
    return { sections: data.items, source: "api" };
  } catch (error) {
    const message = errorMessage(error, "Content API request failed");
    if (!canUseMock(error)) return { sections: getDefaultContentSections(), source: "error", error: message };
    console.warn("[content] Using demo data:", message);
    return { sections: getDefaultContentSections(), source: "mock", error: message };
  }
}

export async function saveContentSection(section: ContentSection): Promise<void> {
  await apiClient(`/api/admin/content/${section.id}`, {
    method: "PUT",
    body: JSON.stringify({ body: section.body }),
  });
}
