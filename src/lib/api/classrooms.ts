import {
  createMockClassroom,
  getMockClassroom,
  mockClassrooms,
  CLASSROOMS_PER_PAGE,
  updateMockClassroom,
  type Classroom,
  type ClassroomStatus,
} from "@/lib/classrooms-data";
import { apiClient } from "./client";
import { canUseMock, errorMessage, fetchList, type DataSource, type ListResult } from "./fallback";

export type ClassroomsListResult = ListResult<Classroom>;

export function fetchClassrooms(page = 1, limit = CLASSROOMS_PER_PAGE): Promise<ClassroomsListResult> {
  return fetchList("classrooms", "/api/admin/classrooms", page, limit, mockClassrooms);
}

export async function updateClassroomStatus(id: string, status: ClassroomStatus): Promise<void> {
  await apiClient(`/api/admin/classrooms/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function deleteClassroom(id: string): Promise<void> {
  await apiClient(`/api/admin/classrooms/${id}`, { method: "DELETE" });
}

export type ClassroomInput = {
  name: string;
  subject: string;
  schedule: string;
  capacity: number;
  enrolled: number;
  thumbnailUrl: string | null;
  joinUrl: string;
  status: ClassroomStatus;
};

export type ClassroomResult = { classroom: Classroom | null; source: DataSource; error?: string };

/** Throws on failure unless the dev-only mock fallback applies (see `canUseMock`). */
export async function createClassroom(input: ClassroomInput): Promise<ClassroomResult> {
  try {
    const classroom = await apiClient<Classroom>("/api/admin/classrooms", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return { classroom, source: "api" };
  } catch (error) {
    if (!canUseMock(error)) throw error;
    const message = errorMessage(error, "Classrooms API request failed");
    console.warn("[classrooms] Saving locally:", message);
    return { classroom: createMockClassroom(input), source: "mock", error: message };
  }
}

export async function getClassroom(id: string): Promise<ClassroomResult> {
  try {
    const classroom = await apiClient<Classroom>(`/api/admin/classrooms/${id}`);
    return { classroom, source: "api" };
  } catch (error) {
    const message = errorMessage(error, "Classrooms API request failed");
    if (!canUseMock(error)) return { classroom: null, source: "error", error: message };
    console.warn("[classrooms] Using demo data:", message);
    return { classroom: getMockClassroom(id), source: "mock", error: message };
  }
}

/** Throws on failure unless the dev-only mock fallback applies (see `canUseMock`). */
export async function updateClassroom(id: string, input: Partial<ClassroomInput>): Promise<ClassroomResult> {
  try {
    const classroom = await apiClient<Classroom>(`/api/admin/classrooms/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
    return { classroom, source: "api" };
  } catch (error) {
    if (!canUseMock(error)) throw error;
    const message = errorMessage(error, "Classrooms API request failed");
    console.warn("[classrooms] Saving locally:", message);
    return { classroom: updateMockClassroom(id, input), source: "mock", error: message };
  }
}
