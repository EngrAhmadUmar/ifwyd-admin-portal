"use client";

import { ContentEditor } from "@/components/content/ContentEditor";
import { SettingsField, SettingsSelect } from "@/components/settings/SettingsField";
import { createJob, getJob, updateJob } from "@/lib/api/career";
import { errorMessage } from "@/lib/api/fallback";
import { JOB_STATUSES, JOB_TYPES, type JobStatus, type JobType } from "@/lib/career-data";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type JobFormProps = {
  mode: "create" | "edit";
  editId?: string;
};

/** Today as "2026-12-04" in the editor's own time zone. */
function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** "forms.gle/abc" → "https://forms.gle/abc"; null if it isn't a web address. */
function normaliseLink(input: string): string | null {
  const value = input.trim();
  if (!value) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-[12px] text-neutral-500">{children}</p>;
}

export function JobForm({ mode, editId }: JobFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [location, setLocation] = useState("");
  // null = the existing description wasn't returned by the API, so it's left
  // out of the update instead of being overwritten with an empty string.
  const [description, setDescription] = useState<string | null>(mode === "create" ? "" : null);
  const [type, setType] = useState<JobType>("Full-time");
  const [status, setStatus] = useState<JobStatus>("Open");
  const [applyUrl, setApplyUrl] = useState("");
  const [closingDate, setClosingDate] = useState("");
  const [postedAt, setPostedAt] = useState(todayIso);
  const [loading, setLoading] = useState(mode === "edit");
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== "edit" || !editId) return;
    let active = true;
    getJob(editId).then((result) => {
      if (!active) return;
      if (result.source === "error") {
        setLoadError(result.error ?? "Request failed");
        setLoading(false);
        return;
      }
      if (!result.job) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setTitle(result.job.title);
      setDepartment(result.job.department);
      setLocation(result.job.location);
      setDescription(result.job.description ?? null);
      setType(result.job.type);
      setStatus(result.job.status);
      setApplyUrl(result.job.applyUrl ?? "");
      setClosingDate(result.job.closingDate ?? "");
      setPostedAt(result.job.postedAt ?? todayIso());
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [mode, editId]);

  const closingPassed = Boolean(closingDate) && closingDate < todayIso();

  async function handleSave() {
    if (!title.trim()) {
      setFormError("Add a title before saving.");
      return;
    }
    const link = normaliseLink(applyUrl);
    if (link === null) {
      setFormError("The application link doesn't look like a web address — copy it from the browser's address bar.");
      return;
    }
    if (closingDate && postedAt && closingDate < postedAt) {
      setFormError("The closing date is before the posted date.");
      return;
    }
    setFormError(null);
    setSaving(true);

    const fields = {
      title,
      department,
      location,
      type,
      status,
      applyUrl: link,
      closingDate: closingDate || null,
      postedAt,
    };

    try {
      if (mode === "edit" && editId) {
        await updateJob(editId, description === null ? fields : { ...fields, description });
      } else {
        await createJob({ ...fields, description: description ?? "" });
      }
      router.push("/career");
    } catch (error) {
      setFormError(`Couldn't save: ${errorMessage(error, "Save failed")}`);
      setSaving(false);
    }
  }

  if (loadError) {
    return (
      <div className="mt-3 flex min-h-0 flex-1 flex-col items-center justify-center text-center">
        <p role="alert" className="text-[15px] text-red-600">
          Couldn&apos;t load this job posting: {loadError}
        </p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mt-3 flex min-h-0 flex-1 flex-col items-center justify-center text-center">
        <p className="text-[15px] text-neutral-500">That job posting couldn&apos;t be found.</p>
      </div>
    );
  }

  return (
    <div className="mt-3 flex min-h-0 flex-1 flex-col">
      <div className="shrink-0">
        <h1 className="text-[22px] font-semibold text-neutral-900">
          {mode === "edit" ? "Edit Job Posting" : "New Job Posting"}
        </h1>
        <p className="mt-1 text-[15px] font-normal text-neutral-900">
          Open roles are listed on the website&apos;s Careers page and the Get Involved page.
        </p>
      </div>

      {formError && <p className="mt-2 shrink-0 text-[12px] font-medium text-red-600">{formError}</p>}

      <div className="mt-6 min-h-0 flex-1 overflow-y-auto rounded-[10px] border border-neutral-200/80 bg-white shadow-sm">
        {loading ? (
          <p className="py-16 text-center text-[13px] text-neutral-400">Loading...</p>
        ) : (
          <div className="space-y-5 px-6 py-6">
            <SettingsField label="Title" value={title} onChange={setTitle} placeholder="e.g. GBV Programme Officer" />
            <div>
              <div className="grid grid-cols-3 gap-4">
                <SettingsField label="Department" value={department} onChange={setDepartment} placeholder="e.g. Programmes" />
                <SettingsField label="Location" value={location} onChange={setLocation} placeholder="e.g. Bauchi" />
                <SettingsSelect label="Type" value={type} onChange={(value) => setType(value as JobType)} options={JOB_TYPES} />
              </div>
              <Hint>Shown together under the title, e.g. “Programmes · Bauchi · Full-time”.</Hint>
            </div>

            <div>
              <SettingsField
                label="Application link (optional)"
                type="url"
                value={applyUrl}
                onChange={setApplyUrl}
                placeholder="https://forms.gle/..."
              />
              <Hint>
                Where the website&apos;s Apply button goes, e.g. a Google Form. Without one, Apply opens an email to the
                organisation.
              </Hint>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block">
                  <span className="mb-2 block text-[13px] font-medium text-neutral-900">Posted date</span>
                  <input
                    type="date"
                    value={postedAt}
                    onChange={(event) => setPostedAt(event.target.value)}
                    className="h-[47px] w-full rounded-[10px] bg-[#F5F5F5] px-4 text-[14px] text-neutral-900 outline-none focus:ring-2 focus:ring-ifwyd-brand/20"
                  />
                </label>
                <Hint>Shown as “Posted …” when there&apos;s no closing date.</Hint>
              </div>
              <div>
                <label className="block">
                  <span className="mb-2 block text-[13px] font-medium text-neutral-900">Closing date (optional)</span>
                  <input
                    type="date"
                    value={closingDate}
                    onChange={(event) => setClosingDate(event.target.value)}
                    className="h-[47px] w-full rounded-[10px] bg-[#F5F5F5] px-4 text-[14px] text-neutral-900 outline-none focus:ring-2 focus:ring-ifwyd-brand/20"
                  />
                </label>
                <Hint>
                  {closingPassed ? (
                    <span className="font-medium text-amber-700">This date has passed, so the role is no longer on the website.</span>
                  ) : (
                    "Shown as “Closes …”. The role leaves the website after this day."
                  )}
                </Hint>
              </div>
              <div>
                <SettingsSelect
                  label="Status"
                  value={status}
                  onChange={(value) => setStatus(value as JobStatus)}
                  options={JOB_STATUSES}
                />
                <Hint>Only Open roles appear on the website.</Hint>
              </div>
            </div>

            <div className="flex min-h-[240px] flex-col">
              <span className="mb-2 block text-[13px] font-medium text-neutral-900">Description</span>
              <ContentEditor
                content={description ?? ""}
                onChange={setDescription}
                toolbar="article"
                className="max-h-[60vh] min-h-[240px]"
              />
              <Hint>The role, responsibilities and requirements. Use headings and bullet lists to keep it easy to scan.</Hint>
            </div>
          </div>
        )}
      </div>

      <div className="mt-5 flex shrink-0 justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push("/career")}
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
          {saving ? "Saving..." : mode === "edit" ? "Save Changes" : "Create Posting"}
        </button>
      </div>
    </div>
  );
}
