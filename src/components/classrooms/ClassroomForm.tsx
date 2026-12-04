"use client";

import { SettingsField, SettingsSelect } from "@/components/settings/SettingsField";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { createClassroom, getClassroom, updateClassroom } from "@/lib/api/classrooms";
import { errorMessage } from "@/lib/api/fallback";
import { CLASSROOM_STATUSES, type ClassroomStatus } from "@/lib/classrooms-data";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type ClassroomFormProps = {
  mode: "create" | "edit";
  editId?: string;
};

export function ClassroomForm({ mode, editId }: ClassroomFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [schedule, setSchedule] = useState("");
  const [capacity, setCapacity] = useState("0");
  const [enrolled, setEnrolled] = useState("0");
  const [status, setStatus] = useState<ClassroomStatus>("Draft");
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [joinUrl, setJoinUrl] = useState("");
  const [loading, setLoading] = useState(mode === "edit");
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== "edit" || !editId) return;
    let active = true;
    getClassroom(editId).then((result) => {
      if (!active) return;
      if (result.source === "error") {
        setLoadError(result.error ?? "Request failed");
        setLoading(false);
        return;
      }
      if (!result.classroom) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setName(result.classroom.name);
      setSubject(result.classroom.subject);
      setSchedule(result.classroom.schedule);
      setCapacity(String(result.classroom.capacity));
      setEnrolled(String(result.classroom.enrolled));
      setStatus(result.classroom.status);
      setThumbnailUrl(result.classroom.thumbnailUrl ?? null);
      setJoinUrl(result.classroom.joinUrl ?? "");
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
    const capacityNumber = Number(capacity) || 0;
    const enrolledNumber = Number(enrolled) || 0;
    if (capacityNumber > 0 && enrolledNumber > capacityNumber) {
      setFormError(`Enrolled (${enrolledNumber}) can't be more than the capacity (${capacityNumber}).`);
      return;
    }
    const link = joinUrl.trim();
    const normalisedLink = link && !/^https?:\/\//i.test(link) ? `https://${link}` : link;
    setFormError(null);
    setSaving(true);

    const input = {
      name,
      subject,
      schedule,
      capacity: capacityNumber,
      enrolled: enrolledNumber,
      thumbnailUrl,
      joinUrl: normalisedLink,
      status,
    };

    try {
      if (mode === "edit" && editId) {
        await updateClassroom(editId, input);
      } else {
        await createClassroom(input);
      }
      router.push("/classrooms");
    } catch (error) {
      setFormError(`Couldn't save: ${errorMessage(error, "Save failed")}`);
      setSaving(false);
    }
  }

  if (loadError) {
    return (
      <div className="mt-3 flex min-h-0 flex-1 flex-col items-center justify-center text-center">
        <p role="alert" className="text-[15px] text-red-600">
          Couldn&apos;t load this classroom: {loadError}
        </p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mt-3 flex min-h-0 flex-1 flex-col items-center justify-center text-center">
        <p className="text-[15px] text-neutral-500">That classroom couldn&apos;t be found.</p>
      </div>
    );
  }

  return (
    <div className="mt-3 flex min-h-0 flex-1 flex-col">
      <div className="shrink-0">
        <h1 className="text-[22px] font-semibold text-neutral-900">
          {mode === "edit" ? "Edit Classroom" : "New Classroom"}
        </h1>
        <p className="mt-1 text-[15px] font-normal text-neutral-900">
          Shown as a card on the Training tab of the website&apos;s Learning Hub (Resources page), while its status is Active.
        </p>
      </div>

      {formError && <p className="mt-2 shrink-0 text-[12px] font-medium text-red-600">{formError}</p>}

      <div className="mt-6 min-h-0 flex-1 overflow-y-auto rounded-[10px] border border-neutral-200/80 bg-white shadow-sm">
        {loading ? (
          <p className="py-16 text-center text-[13px] text-neutral-400">Loading...</p>
        ) : (
          <div className="space-y-5 px-6 py-6">
            <ImageUploadField
              label="Cover image"
              kind="cover"
              value={thumbnailUrl}
              onChange={setThumbnailUrl}
              hint="The photo on the class's card. Landscape works best."
            />
            <SettingsField label="Name" value={name} onChange={setName} placeholder="e.g. Introduction to Gender-Based Violence" />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <SettingsField label="Subject" value={subject} onChange={setSubject} placeholder="e.g. GBV Awareness" />
                <p className="mt-1 text-[12px] text-neutral-500">The small heading above the name on the card.</p>
              </div>
              <div>
                <SettingsField label="Schedule" value={schedule} onChange={setSchedule} placeholder="e.g. Mon & Wed, 10am  ·  Online" />
                <p className="mt-1 text-[12px] text-neutral-500">Shown in the badge on the photo — keep it short.</p>
              </div>
            </div>
            <div>
              <SettingsField
                label="Join link (online classes, optional)"
                type="url"
                value={joinUrl}
                onChange={setJoinUrl}
                placeholder="https://classroom.google.com/c/..."
              />
              <p className="mt-1 text-[12px] text-neutral-500">
                Where people go to join, e.g. a Google Classroom invite. Without one, the card asks people to register their interest.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <SettingsField label="Capacity" type="number" value={capacity} onChange={setCapacity} />
              <SettingsField label="Enrolled" type="number" value={enrolled} onChange={setEnrolled} />
              <SettingsSelect
                label="Status"
                value={status}
                onChange={(value) => setStatus(value as ClassroomStatus)}
                options={CLASSROOM_STATUSES}
              />
            </div>
            <p className="-mt-2 text-[12px] text-neutral-500">
              Capacity and enrolled are for your records (0 capacity = no limit). Only Active classes appear on the website.
            </p>
          </div>
        )}
      </div>

      <div className="mt-5 flex shrink-0 justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push("/classrooms")}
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
          {saving ? "Saving..." : mode === "edit" ? "Save Changes" : "Create Classroom"}
        </button>
      </div>
    </div>
  );
}
