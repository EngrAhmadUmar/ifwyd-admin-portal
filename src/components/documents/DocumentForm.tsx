"use client";

import { MediaPickerModal } from "@/components/media/MediaPickerModal";
import { SettingsField, SettingsSelect, SettingsTextArea } from "@/components/settings/SettingsField";
import { documentsApi } from "@/lib/api/documents";
import { errorMessage } from "@/lib/api/fallback";
import { uploadMediaFile } from "@/lib/api/media";
import { DOCUMENT_CATEGORIES, type DocumentCategory, type SiteDocumentInput } from "@/lib/documents-data";
import { resolveMediaUrl } from "@/lib/media-url";
import { FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type DocumentFormProps = {
  mode: "create" | "edit";
  editId?: string;
};

function fileLabel(url: string) {
  try {
    return decodeURIComponent(new URL(url).pathname.split("/").pop() || url);
  } catch {
    return url;
  }
}

export function DocumentForm({ mode, editId }: DocumentFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DocumentCategory>("Annual report");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [year, setYear] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [loading, setLoading] = useState(mode === "edit");
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== "edit" || !editId) return;
    let active = true;
    documentsApi.get(editId).then((result) => {
      if (!active) return;
      if (result.source === "error") {
        setLoadError(result.error ?? "Request failed");
      } else if (!result.item) {
        setNotFound(true);
      } else {
        setTitle(result.item.title);
        setCategory(result.item.category);
        setDescription(result.item.description);
        setUrl(result.item.url);
        setYear(result.item.year ? String(result.item.year) : "");
        setSortOrder(String(result.item.sortOrder));
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [mode, editId]);

  async function handleUpload(file: File | undefined) {
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (!file) return;
    setFormError(null);
    setUploading(true);
    try {
      const item = await uploadMediaFile(file, file.name);
      setUrl(item.url);
      setFileName(item.filename);
    } catch (error) {
      setFormError(`Couldn't upload: ${errorMessage(error, "Upload failed")}`);
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    if (!title.trim()) {
      setFormError("Add a title before saving.");
      return;
    }
    if (!url.trim()) {
      setFormError("Upload a PDF, choose one from the library, or add a link.");
      return;
    }
    setFormError(null);
    setSaving(true);

    const input: SiteDocumentInput = {
      title,
      category,
      description,
      url: url.trim(),
      year: year.trim() ? Number(year) : null,
      sortOrder: Number(sortOrder) || 0,
    };

    try {
      if (mode === "edit" && editId) await documentsApi.update(editId, input);
      else await documentsApi.create(input);
      router.push("/documents");
    } catch (error) {
      setFormError(`Couldn't save: ${errorMessage(error, "Save failed")}`);
      setSaving(false);
    }
  }

  if (loadError || notFound) {
    return (
      <div className="mt-3 flex min-h-0 flex-1 flex-col items-center justify-center text-center">
        <p role={loadError ? "alert" : undefined} className={loadError ? "text-[15px] text-red-600" : "text-[15px] text-neutral-500"}>
          {loadError ? `Couldn't load this document: ${loadError}` : "That document couldn't be found."}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3 flex min-h-0 flex-1 flex-col">
      <div className="shrink-0">
        <h1 className="text-[22px] font-semibold text-neutral-900">{mode === "edit" ? "Edit Document" : "New Document"}</h1>
        <p className="mt-1 text-[15px] font-normal text-neutral-900">
          Reports are listed under “Reports” on the website&apos;s Resources page; policies under “Policies”.
        </p>
      </div>

      {formError && <p className="mt-2 shrink-0 text-[12px] font-medium text-red-600">{formError}</p>}

      <div className="mt-6 min-h-0 flex-1 overflow-y-auto rounded-[10px] border border-neutral-200/80 bg-white shadow-sm">
        {loading ? (
          <p className="py-16 text-center text-[13px] text-neutral-400">Loading...</p>
        ) : (
          <div className="space-y-5 px-6 py-6">
            <div className="grid grid-cols-2 gap-4">
              <SettingsField label="Title" value={title} onChange={setTitle} placeholder="e.g. Annual Report 2025" />
              <SettingsSelect
                label="Type"
                value={category}
                onChange={(value) => setCategory(value as DocumentCategory)}
                options={DOCUMENT_CATEGORIES}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <SettingsField label="Year (optional)" type="number" value={year} onChange={setYear} placeholder="e.g. 2025" />
              <SettingsField
                label="Display order"
                type="number"
                value={sortOrder}
                onChange={setSortOrder}
                placeholder="Lower numbers show first"
              />
            </div>

            <div>
              <span className="mb-2 block text-[13px] font-medium text-neutral-900">File</span>
              {url ? (
                <div className="mb-3 flex items-center gap-3 rounded-[10px] bg-[#F5F5F5] px-4 py-3">
                  <FileText className="h-5 w-5 shrink-0 text-ifwyd-brand" strokeWidth={1.75} />
                  <a
                    href={resolveMediaUrl(url) ?? url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 flex-1 truncate text-[13px] font-medium text-neutral-800 underline-offset-2 hover:underline"
                  >
                    {fileName ?? fileLabel(url)}
                  </a>
                  <button type="button" onClick={() => { setUrl(""); setFileName(null); }} className="text-[12px] font-medium text-neutral-500 hover:text-red-600">
                    Remove
                  </button>
                </div>
              ) : null}
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="font-medium text-ifwyd-brand hover:text-ifwyd-brand-dark disabled:opacity-60"
                >
                  {uploading ? "Uploading…" : url ? "Upload a different PDF" : "Upload PDF"}
                </button>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  disabled={uploading}
                  className="font-medium text-ifwyd-brand hover:text-ifwyd-brand-dark disabled:opacity-60"
                >
                  Choose from library
                </button>
              </div>
              <div className="mt-3">
                <SettingsField
                  label="…or link to a web page"
                  type="url"
                  value={url}
                  onChange={(value) => {
                    setUrl(value);
                    setFileName(null);
                  }}
                  placeholder="https://..."
                />
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                onChange={(event) => handleUpload(event.target.files?.[0])}
                className="hidden"
              />
              <MediaPickerModal
                open={pickerOpen}
                kind="document"
                onClose={() => setPickerOpen(false)}
                onSelect={(item) => {
                  setUrl(item.url);
                  setFileName(item.filename);
                }}
              />
            </div>

            <SettingsTextArea
              label="Description (shown on policy cards)"
              value={description}
              onChange={setDescription}
              rows={3}
              placeholder="e.g. How we protect children and vulnerable adults."
            />
          </div>
        )}
      </div>

      <div className="mt-5 flex shrink-0 justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push("/documents")}
          className="h-[52px] rounded-full bg-[#F0F0F0] px-8 text-[15px] font-medium text-neutral-900 transition-colors hover:bg-[#E8E8E8]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || loading || uploading}
          className="h-[52px] rounded-full bg-ifwyd-brand px-8 text-[15px] font-medium text-white transition-colors hover:bg-ifwyd-brand-dark disabled:opacity-60"
        >
          {saving ? "Saving..." : mode === "edit" ? "Save Changes" : "Add Document"}
        </button>
      </div>
    </div>
  );
}
