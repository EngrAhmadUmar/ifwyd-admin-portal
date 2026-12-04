"use client";

import { SettingsField, SettingsTextArea } from "@/components/settings/SettingsField";
import { SettingsToggleRow } from "@/components/settings/SettingsToggle";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { errorMessage } from "@/lib/api/fallback";
import { testimonialsApi } from "@/lib/api/testimonials";
import type { TestimonialInput } from "@/lib/testimonials-data";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type TestimonialFormProps = {
  mode: "create" | "edit";
  editId?: string;
};

export function TestimonialForm({ mode, editId }: TestimonialFormProps) {
  const router = useRouter();
  const [quote, setQuote] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [story, setStory] = useState("");
  const [featured, setFeatured] = useState(false);
  const [sortOrder, setSortOrder] = useState("0");
  const [loading, setLoading] = useState(mode === "edit");
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== "edit" || !editId) return;
    let active = true;
    testimonialsApi.get(editId).then((result) => {
      if (!active) return;
      if (result.source === "error") {
        setLoadError(result.error ?? "Request failed");
      } else if (!result.item) {
        setNotFound(true);
      } else {
        setQuote(result.item.quote);
        setName(result.item.name);
        setRole(result.item.role);
        setPhotoUrl(result.item.photoUrl);
        setStory(result.item.story);
        setFeatured(result.item.featured);
        setSortOrder(String(result.item.sortOrder));
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [mode, editId]);

  async function handleSave() {
    if (!quote.trim() || !name.trim()) {
      setFormError("Add the quote and the person's name before saving.");
      return;
    }
    setFormError(null);
    setSaving(true);

    const input: TestimonialInput = {
      quote,
      name,
      role,
      photoUrl,
      story,
      featured,
      sortOrder: Number(sortOrder) || 0,
    };

    try {
      if (mode === "edit" && editId) await testimonialsApi.update(editId, input);
      else await testimonialsApi.create(input);
      router.push("/testimonials");
    } catch (error) {
      setFormError(`Couldn't save: ${errorMessage(error, "Save failed")}`);
      setSaving(false);
    }
  }

  if (loadError || notFound) {
    return (
      <div className="mt-3 flex min-h-0 flex-1 flex-col items-center justify-center text-center">
        <p role={loadError ? "alert" : undefined} className={loadError ? "text-[15px] text-red-600" : "text-[15px] text-neutral-500"}>
          {loadError ? `Couldn't load this story: ${loadError}` : "That story couldn't be found."}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3 flex min-h-0 flex-1 flex-col">
      <div className="shrink-0">
        <h1 className="text-[22px] font-semibold text-neutral-900">{mode === "edit" ? "Edit Story" : "New Story"}</h1>
        <p className="mt-1 text-[15px] font-normal text-neutral-900">
          Real words from real participants, shown on the website&apos;s Our Impact page. Get their permission first.
        </p>
      </div>

      {formError && <p className="mt-2 shrink-0 text-[12px] font-medium text-red-600">{formError}</p>}

      <div className="mt-6 min-h-0 flex-1 overflow-y-auto rounded-[10px] border border-neutral-200/80 bg-white shadow-sm">
        {loading ? (
          <p className="py-16 text-center text-[13px] text-neutral-400">Loading...</p>
        ) : (
          <div className="space-y-5 px-6 py-6">
            <SettingsTextArea label="Quote" value={quote} onChange={setQuote} rows={3} placeholder="In their own words" />
            <div className="grid grid-cols-2 gap-4">
              <SettingsField label="Name" value={name} onChange={setName} />
              <SettingsField
                label="Role or programme"
                value={role}
                onChange={setRole}
                placeholder="e.g. Skill Acquisition Programme, Toro"
              />
            </div>
            <ImageUploadField
              label="Photo (optional)"
              kind="photo"
              value={photoUrl}
              onChange={setPhotoUrl}
              hint="Without a photo, the website shows the person's initials."
            />
            <SettingsToggleRow
              label="Feature as the Story of Change"
              description="Shown large near the top of the Our Impact page, with the story below. Only one story can be featured — this replaces any other."
              checked={featured}
              onChange={setFeatured}
            />
            {featured && (
              <SettingsTextArea
                label="Story (shown under the featured quote)"
                value={story}
                onChange={setStory}
                rows={4}
                placeholder="e.g. Zainab joined our skill acquisition programme at 19…"
              />
            )}
            <div className="max-w-[240px]">
              <SettingsField
                label="Display order"
                type="number"
                value={sortOrder}
                onChange={setSortOrder}
                placeholder="Lower numbers show first"
              />
            </div>
          </div>
        )}
      </div>

      <div className="mt-5 flex shrink-0 justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push("/testimonials")}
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
          {saving ? "Saving..." : mode === "edit" ? "Save Changes" : "Add Story"}
        </button>
      </div>
    </div>
  );
}
