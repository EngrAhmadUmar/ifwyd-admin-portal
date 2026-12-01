import {
  mockVolunteerApplications,
  VOLUNTEER_PER_PAGE,
  type SubmissionStatus,
  type VolunteerApplication,
} from "@/lib/volunteer-data";
import { apiClient } from "./client";
import { fetchList, type ListResult } from "./fallback";

export type VolunteerListResult = ListResult<VolunteerApplication>;

export function fetchVolunteerApplications(page = 1, limit = VOLUNTEER_PER_PAGE): Promise<VolunteerListResult> {
  return fetchList("volunteer", "/api/admin/volunteer", page, limit, mockVolunteerApplications);
}

export async function updateVolunteerStatus(id: string, status: SubmissionStatus): Promise<void> {
  await apiClient(`/api/admin/volunteer/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function deleteVolunteerApplication(id: string): Promise<void> {
  await apiClient(`/api/admin/volunteer/${id}`, { method: "DELETE" });
}
