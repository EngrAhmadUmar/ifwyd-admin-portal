import {
  createMockProject,
  getMockProject,
  mockProjects,
  PROJECTS_PER_PAGE,
  updateMockProject,
  type Project,
  type ProjectStoryFields,
  type ProjectFocusArea,
  type ProjectStatus,
} from "@/lib/projects-data";
import { apiClient } from "./client";
import { canUseMock, errorMessage, fetchList, type DataSource, type ListResult } from "./fallback";

export type ProjectsListResult = ListResult<Project>;

export function fetchProjects(page = 1, limit = PROJECTS_PER_PAGE): Promise<ProjectsListResult> {
  return fetchList("projects", "/api/admin/projects", page, limit, mockProjects);
}

export async function updateProjectStatus(id: string, status: ProjectStatus): Promise<void> {
  await apiClient(`/api/admin/projects/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function deleteProject(id: string): Promise<void> {
  await apiClient(`/api/admin/projects/${id}`, { method: "DELETE" });
}

export type CreateProjectInput = ProjectStoryFields & {
  title: string;
  summary: string;
  focusArea: ProjectFocusArea;
  tags: string[];
  thumbnailUrl: string | null;
  /** Extra photos for the project page's Gallery section, in display order. */
  galleryUrls: string[];
  body: string;
  status: ProjectStatus;
};

export type CreateProjectResult = { project: Project; source: "api" | "mock"; error?: string };

/** Throws on failure unless the dev-only mock fallback applies (see `canUseMock`). */
export async function createProject(input: CreateProjectInput): Promise<CreateProjectResult> {
  try {
    const project = await apiClient<Project>("/api/admin/projects", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return { project, source: "api" };
  } catch (error) {
    if (!canUseMock(error)) throw error;
    const message = errorMessage(error, "Projects API request failed");
    console.warn("[projects] Saving locally:", message);
    return { project: createMockProject(input), source: "mock", error: message };
  }
}

export type ProjectFetchResult = { project: Project | null; source: DataSource; error?: string };

export async function getProject(id: string): Promise<ProjectFetchResult> {
  try {
    const project = await apiClient<Project>(`/api/admin/projects/${id}`);
    return { project, source: "api" };
  } catch (error) {
    const message = errorMessage(error, "Projects API request failed");
    if (!canUseMock(error)) return { project: null, source: "error", error: message };
    console.warn("[projects] Using demo data:", message);
    return { project: getMockProject(id), source: "mock", error: message };
  }
}

export type UpdateProjectInput = Partial<CreateProjectInput>;

/** Throws on failure unless the dev-only mock fallback applies (see `canUseMock`). */
export async function updateProject(id: string, input: UpdateProjectInput): Promise<ProjectFetchResult> {
  try {
    const project = await apiClient<Project>(`/api/admin/projects/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
    return { project, source: "api" };
  } catch (error) {
    if (!canUseMock(error)) throw error;
    const message = errorMessage(error, "Projects API request failed");
    console.warn("[projects] Saving locally:", message);
    return { project: updateMockProject(id, input), source: "mock", error: message };
  }
}
