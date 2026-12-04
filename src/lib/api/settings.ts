import { getDefaultSettings, type SettingsState } from "@/lib/settings-data";
import { apiClient } from "./client";
import { canUseMock, errorMessage, type DataSource } from "./fallback";

export type SettingsResult = {
  settings: SettingsState;
  source: DataSource;
  error?: string;
};

/**
 * On "error" the returned settings are placeholders, not the saved ones —
 * the page must not let them be saved back over the real values.
 */
export async function fetchSettings(): Promise<SettingsResult> {
  try {
    const settings = await apiClient<SettingsState>("/api/admin/settings");
    return { settings, source: "api" };
  } catch (error) {
    const message = errorMessage(error, "Settings API request failed");
    if (!canUseMock(error)) return { settings: getDefaultSettings(), source: "error", error: message };
    console.warn("[settings] Using demo data:", message);
    return { settings: getDefaultSettings(), source: "mock", error: message };
  }
}

export async function saveSettings(settings: SettingsState): Promise<SettingsResult> {
  const saved = await apiClient<SettingsState>("/api/admin/settings", {
    method: "PATCH",
    body: JSON.stringify(settings),
  });
  return { settings: saved, source: "api" };
}

export async function resetSettings(): Promise<SettingsResult> {
  const settings = await apiClient<SettingsState>("/api/admin/settings/reset", { method: "POST" });
  return { settings, source: "api" };
}
