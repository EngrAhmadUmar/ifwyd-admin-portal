import { mockContactMessages, CONTACT_PER_PAGE, type ContactMessage, type MessageStatus } from "@/lib/contact-data";
import { apiClient } from "./client";
import { fetchList, type ListResult } from "./fallback";

export type ContactListResult = ListResult<ContactMessage>;

export function fetchContactMessages(page = 1, limit = CONTACT_PER_PAGE): Promise<ContactListResult> {
  return fetchList("contact", "/api/admin/contact", page, limit, mockContactMessages);
}

export async function updateContactStatus(id: string, status: MessageStatus): Promise<void> {
  await apiClient(`/api/admin/contact/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function deleteContactMessage(id: string): Promise<void> {
  await apiClient(`/api/admin/contact/${id}`, { method: "DELETE" });
}
