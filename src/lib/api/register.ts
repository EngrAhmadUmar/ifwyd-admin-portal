import { mockRegistrations, REGISTER_PER_PAGE, type Registration } from "@/lib/register-data";
import type { SubmissionStatus } from "@/lib/volunteer-data";
import { apiClient } from "./client";
import { fetchList, type ListResult } from "./fallback";

export type RegistrationsListResult = ListResult<Registration>;

export function fetchRegistrations(page = 1, limit = REGISTER_PER_PAGE): Promise<RegistrationsListResult> {
  return fetchList("register", "/api/admin/register", page, limit, mockRegistrations);
}

export async function updateRegistrationStatus(id: string, status: SubmissionStatus): Promise<void> {
  await apiClient(`/api/admin/register/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function deleteRegistration(id: string): Promise<void> {
  await apiClient(`/api/admin/register/${id}`, { method: "DELETE" });
}
