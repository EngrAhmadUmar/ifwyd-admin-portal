import {
  createMockJob,
  getMockJob,
  mockJobs,
  CAREER_PER_PAGE,
  updateMockJob,
  type JobPosting,
  type JobStatus,
  type JobType,
} from "@/lib/career-data";
import { apiClient } from "./client";
import { canUseMock, errorMessage, fetchList, type DataSource, type ListResult } from "./fallback";

export type JobsListResult = ListResult<JobPosting>;

export function fetchJobs(page = 1, limit = CAREER_PER_PAGE): Promise<JobsListResult> {
  return fetchList("career", "/api/admin/career", page, limit, mockJobs);
}

export async function updateJobStatus(id: string, status: JobStatus): Promise<void> {
  await apiClient(`/api/admin/career/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function deleteJob(id: string): Promise<void> {
  await apiClient(`/api/admin/career/${id}`, { method: "DELETE" });
}

export type JobInput = {
  title: string;
  department: string;
  location: string;
  description: string;
  type: JobType;
  status: JobStatus;
  applyUrl: string;
  /** "2026-12-31", or null for no deadline. */
  closingDate: string | null;
  /** "2026-11-02". */
  postedAt: string;
};

export type JobResult = { job: JobPosting | null; source: DataSource; error?: string };

/** Throws on failure unless the dev-only mock fallback applies (see `canUseMock`). */
export async function createJob(input: JobInput): Promise<JobResult> {
  try {
    const job = await apiClient<JobPosting>("/api/admin/career", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return { job, source: "api" };
  } catch (error) {
    if (!canUseMock(error)) throw error;
    const message = errorMessage(error, "Career API request failed");
    console.warn("[career] Saving locally:", message);
    return { job: createMockJob(input), source: "mock", error: message };
  }
}

export async function getJob(id: string): Promise<JobResult> {
  try {
    const job = await apiClient<JobPosting>(`/api/admin/career/${id}`);
    return { job, source: "api" };
  } catch (error) {
    const message = errorMessage(error, "Career API request failed");
    if (!canUseMock(error)) return { job: null, source: "error", error: message };
    console.warn("[career] Using demo data:", message);
    return { job: getMockJob(id), source: "mock", error: message };
  }
}

/** Throws on failure unless the dev-only mock fallback applies (see `canUseMock`). */
export async function updateJob(id: string, input: Partial<JobInput>): Promise<JobResult> {
  try {
    const job = await apiClient<JobPosting>(`/api/admin/career/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
    return { job, source: "api" };
  } catch (error) {
    if (!canUseMock(error)) throw error;
    const message = errorMessage(error, "Career API request failed");
    console.warn("[career] Saving locally:", message);
    return { job: updateMockJob(id, input), source: "mock", error: message };
  }
}
