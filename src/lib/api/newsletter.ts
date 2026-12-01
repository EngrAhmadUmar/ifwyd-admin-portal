import { mockSubscribers, NEWSLETTER_PER_PAGE, type NewsletterSubscriber } from "@/lib/newsletter-data";
import { apiClient } from "./client";
import { canUseMock, fetchList, type ListResult } from "./fallback";

export type NewsletterListResult = ListResult<NewsletterSubscriber>;

export function fetchSubscribers(page = 1, limit = NEWSLETTER_PER_PAGE): Promise<NewsletterListResult> {
  return fetchList("newsletter", "/api/admin/newsletter", page, limit, mockSubscribers);
}

/** Every subscriber, for CSV export. Throws on failure (outside the dev-only mock fallback). */
export async function exportSubscribers(): Promise<NewsletterSubscriber[]> {
  try {
    const data = await apiClient<{ items: NewsletterSubscriber[] }>("/api/admin/newsletter/export");
    return data.items;
  } catch (error) {
    if (!canUseMock(error)) throw error;
    return mockSubscribers;
  }
}

export async function deleteSubscriber(id: string): Promise<void> {
  await apiClient(`/api/admin/newsletter/${id}`, { method: "DELETE" });
}
