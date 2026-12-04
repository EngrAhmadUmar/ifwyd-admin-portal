import { getDefaultDonateSettings, type DonateSettings } from "@/lib/donate-data";
import { apiClient } from "./client";
import { canUseMock, errorMessage, type DataSource } from "./fallback";

export type DonateSettingsResult = {
  settings: DonateSettings;
  source: DataSource;
  error?: string;
};

/**
 * On "error" the returned settings are placeholders, not the saved ones —
 * the page must not let them be saved back over the real values.
 */
export async function fetchDonateSettings(): Promise<DonateSettingsResult> {
  try {
    const settings = await apiClient<DonateSettings>("/api/admin/donate");
    return { settings, source: "api" };
  } catch (error) {
    const message = errorMessage(error, "Donate settings API request failed");
    if (!canUseMock(error)) return { settings: getDefaultDonateSettings(), source: "error", error: message };
    console.warn("[donate] Using demo data:", message);
    return { settings: getDefaultDonateSettings(), source: "mock", error: message };
  }
}

export async function saveDonateSettings(settings: DonateSettings): Promise<DonateSettingsResult> {
  const saved = await apiClient<DonateSettings>("/api/admin/donate", {
    method: "PATCH",
    body: JSON.stringify(settings),
  });
  return { settings: saved, source: "api" };
}
