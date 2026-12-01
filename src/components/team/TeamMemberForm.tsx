"use client";

import { SettingsField, SettingsSelect } from "@/components/settings/SettingsField";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { errorMessage } from "@/lib/api/fallback";
import { teamApi } from "@/lib/api/team";
import { TEAM_GROUPS, type TeamGroup, type TeamMemberInput } from "@/lib/team-data";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type TeamMemberFormProps = {
  mode: "create" | "edit";
  editId?: string;
};

export function TeamMemberForm({ mode, editId }: TeamMemberFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [group, setGroup] = useState<TeamGroup>("Staff");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [linkedin, setLinkedin] = useState("");
  const [email, setEmail] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [loading, setLoading] = useState(mode === "edit");
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== "edit" || !editId) return;
    let active = true;
    teamApi.get(editId).then((result) => {
      if (!active) return;
      if (result.source === "error") {
        setLoadError(result.error ?? "Request failed");
      } else if (!result.item) {
        setNotFound(true);
      } else {
        setName(result.item.name);
        setRole(result.item.role);
        setGroup(result.item.group);
        setPhotoUrl(result.item.photoUrl);
        setLinkedin(result.item.linkedin);
        setEmail(result.item.email);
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
      setFormError("Add a name before saving.");
      return;
    }
    setFormError(null);
    setSaving(true);

    const input: TeamMemberInput = {
      name,
      role,
      group,
      photoUrl,
      linkedin: linkedin.trim(),
      email: email.trim(),
      sortOrder: Number(sortOrder) || 0,
    };

    try {
      if (mode === "edit" && editId) await teamApi.update(editId, input);
      else await teamApi.create(input);
      router.push("/team");
    } catch (error) {
      setFormError(`Couldn't save: ${errorMessage(error, "Save failed")}`);
      setSaving(false);
    }
  }

  if (loadError || notFound) {
    return (
      <div className="mt-3 flex h-full min-h-0 flex-col items-center justify-center text-center">
        <p role={loadError ? "alert" : undefined} className={loadError ? "text-[15px] text-red-600" : "text-[15px] text-neutral-500"}>
          {loadError ? `Couldn't load this team member: ${loadError}` : "That team member couldn't be found."}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3 flex h-full min-h-0 flex-col overflow-hidden">
      <div className="shrink-0">
        <h1 className="text-[22px] font-semibold text-neutral-900">{mode === "edit" ? "Edit Team Member" : "New Team Member"}</h1>
        <p className="mt-1 text-[15px] font-normal text-neutral-900">Shown on the website&apos;s About page under “Our Team”.</p>
      </div>

      {formError && <p className="mt-2 shrink-0 text-[12px] font-medium text-red-600">{formError}</p>}

      <div className="mt-6 min-h-0 flex-1 overflow-y-auto rounded-[10px] border border-neutral-200/80 bg-white shadow-sm">
        {loading ? (
          <p className="py-16 text-center text-[13px] text-neutral-400">Loading...</p>
        ) : (
          <div className="space-y-5 px-6 py-6">
            <ImageUploadField
              label="Photo"
              kind="photo"
              value={photoUrl}
              onChange={setPhotoUrl}
              hint="Portrait works best. Without a photo, the website shows initials."
            />
            <div className="grid grid-cols-2 gap-4">
              <SettingsField label="Name" value={name} onChange={setName} />
              <SettingsField label="Role" value={role} onChange={setRole} placeholder="e.g. Programme Lead" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <SettingsSelect label="Group" value={group} onChange={(value) => setGroup(value as TeamGroup)} options={TEAM_GROUPS} />
              <SettingsField
                label="Display order"
                type="number"
                value={sortOrder}
                onChange={setSortOrder}
                placeholder="Lower numbers show first"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <SettingsField
                label="LinkedIn (optional)"
                type="url"
                value={linkedin}
                onChange={setLinkedin}
                placeholder="https://linkedin.com/in/..."
              />
              <SettingsField label="Email (optional)" type="email" value={email} onChange={setEmail} />
            </div>
          </div>
        )}
      </div>

      <div className="mt-5 flex shrink-0 justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push("/team")}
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
          {saving ? "Saving..." : mode === "edit" ? "Save Changes" : "Add Member"}
        </button>
      </div>
    </div>
  );
}
