"use client";

import { SettingsField } from "@/components/settings/SettingsField";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { errorMessage } from "@/lib/api/fallback";
import { partnersApi } from "@/lib/api/partners";
import type { PartnerInput } from "@/lib/partners-data";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type PartnerFormProps = {
  mode: "create" | "edit";
  editId?: string;
};

export function PartnerForm({ mode, editId }: PartnerFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [loading, setLoading] = useState(mode === "edit");
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== "edit" || !editId) return;
    let active = true;
    partnersApi.get(editId).then((result) => {
      if (!active) return;
      if (result.source === "error") {
        setLoadError(result.error ?? "Request failed");
      } else if (!result.item) {
        setNotFound(true);
      } else {
        setName(result.item.name);
        setLogoUrl(result.item.logoUrl);
        setWebsiteUrl(result.item.websiteUrl);
        setSortOrder(String(result.item.sortOrder));
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [mode, editId]);

  async function handleSave() {
    if (!name.trim()) {
      setFormError("Add the partner's name before saving.");
      return;
    }
    setFormError(null);
    setSaving(true);

    const input: PartnerInput = { name, logoUrl, websiteUrl: websiteUrl.trim(), sortOrder: Number(sortOrder) || 0 };

    try {
      if (mode === "edit" && editId) await partnersApi.update(editId, input);
      else await partnersApi.create(input);
      router.push("/partners");
    } catch (error) {
      setFormError(`Couldn't save: ${errorMessage(error, "Save failed")}`);
      setSaving(false);
    }
  }

  if (loadError || notFound) {
    return (
      <div className="mt-3 flex h-full min-h-0 flex-col items-center justify-center text-center">
        <p role={loadError ? "alert" : undefined} className={loadError ? "text-[15px] text-red-600" : "text-[15px] text-neutral-500"}>
          {loadError ? `Couldn't load this partner: ${loadError}` : "That partner couldn't be found."}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3 flex h-full min-h-0 flex-col overflow-hidden">
      <div className="shrink-0">
        <h1 className="text-[22px] font-semibold text-neutral-900">{mode === "edit" ? "Edit Partner" : "New Partner"}</h1>
        <p className="mt-1 text-[15px] font-normal text-neutral-900">
          Shown in “Our Partners” on the homepage (first five) and the About page (all).
        </p>
      </div>

      {formError && <p className="mt-2 shrink-0 text-[12px] font-medium text-red-600">{formError}</p>}

      <div className="mt-6 min-h-0 flex-1 overflow-y-auto rounded-[10px] border border-neutral-200/80 bg-white shadow-sm">
        {loading ? (
          <p className="py-16 text-center text-[13px] text-neutral-400">Loading...</p>
        ) : (
          <div className="space-y-5 px-6 py-6">
            <ImageUploadField
              label="Logo"
              kind="logo"
              value={logoUrl}
              onChange={setLogoUrl}
              hint="A PNG with a transparent background looks best. Without a logo, the name is shown."
            />
            <div className="grid grid-cols-2 gap-4">
              <SettingsField label="Name" value={name} onChange={setName} />
              <SettingsField
                label="Display order"
                type="number"
                value={sortOrder}
                onChange={setSortOrder}
                placeholder="Lower numbers show first"
              />
            </div>
            <SettingsField
              label="Website (optional)"
              type="url"
              value={websiteUrl}
              onChange={setWebsiteUrl}
              placeholder="https://..."
            />
          </div>
        )}
      </div>

      <div className="mt-5 flex shrink-0 justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push("/partners")}
          className="h-[52px] rounded-full bg-[#F0F0F0] px-8 text-[15px] font-medium text-neutral-900 transition-colors hover:bg-[#E8E8E8]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || loading}
          className="h-[52px] rounded-full bg-ifwyd-brand px-8 text-[15px] font-medium text-white transition-colors hover:bg-ifwyd-brand-dark disabled:opacity-60"
        >
          {saving ? "Saving..." : mode === "edit" ? "Save Changes" : "Add Partner"}
        </button>
      </div>
    </div>
  );
}
