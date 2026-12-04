"use client";

import { ContentEditor } from "@/components/content/ContentEditor";
import { GalleryField } from "@/components/media/GalleryField";
import { SettingsToggleRow } from "@/components/settings/SettingsToggle";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { errorMessage } from "@/lib/api/fallback";
import { createNews, getNews, updateNews, type CreateNewsInput } from "@/lib/api/news";
import { createProject, getProject, updateProject, type CreateProjectInput } from "@/lib/api/projects";
import type { ContentType } from "@/lib/dashboard-data";
import { resolveMediaUrl } from "@/lib/media-url";
import { NEWS_CATEGORIES } from "@/lib/news-data";
import {
  EMPTY_PROJECT_STORY,
  PROJECT_FOCUS_AREAS,
  type ProjectFocusArea,
  type ProjectStoryFields,
} from "@/lib/projects-data";
import { cn } from "@/lib/utils";
import { ArrowUpRight, ExternalLink } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/** Recommended summary length: what shows in link previews before being cut off. */
const SUMMARY_TARGET = 160;
const SUMMARY_MAX = 300;

/** Projects only: card summaries are still taken from the start of the body. */
function deriveExcerpt(html: string, maxLength = 160): string {
  const text = html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trimEnd()}…`;
}

/** Today as "2026-12-04" in the editor's own time zone. */
function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function formatDisplayDate(iso: string): string {
  const date = new Date(`${iso}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** "punchng.com/story" → "https://punchng.com/story"; null if it isn't a web address. */
function normaliseArticleLink(input: string): string | null {
  const value = input.trim();
  if (!value) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const inputClass =
  "h-[47px] w-full rounded-[10px] bg-[#F5F5F5] px-4 text-[12px] font-light text-neutral-900 outline-none focus:ring-2 focus:ring-ifwyd-brand/20";
const labelClass = "mb-2 block text-[12px] font-medium text-neutral-900";
const hintClass = "mt-1 block text-[11px] text-neutral-500";

type SaveState = "publish" | "draft" | null;

type NewPostFormProps = {
  mode?: "create" | "edit";
  editId?: string;
};

export function NewPostForm({ mode = "create", editId }: NewPostFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialType: ContentType = searchParams.get("type") === "project" ? "Projects" : "News";

  const [postType, setPostType] = useState<ContentType>(initialType);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(postType === "News" ? NEWS_CATEGORIES[0] : PROJECT_FOCUS_AREAS[0]);
  const [tagsInput, setTagsInput] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  // Extra photos for the Gallery section under the article / at the bottom of the project page.
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [body, setBody] = useState("");
  // News only
  const [summary, setSummary] = useState("");
  const [articleLink, setArticleLink] = useState("");
  const [publishedAt, setPublishedAt] = useState(todayIso);
  const [coverAlt, setCoverAlt] = useState("");
  // Projects only: the saved summary, kept when the body is empty
  const [originalExcerpt, setOriginalExcerpt] = useState("");
  // Projects only: hero tag, "What changed", quote, facts, donate line and the two switches
  const [story, setStory] = useState<ProjectStoryFields>(EMPTY_PROJECT_STORY);
  const updateStory = <K extends keyof ProjectStoryFields>(key: K, value: ProjectStoryFields[K]) =>
    setStory((current) => ({ ...current, [key]: value }));

  const [loadingExisting, setLoadingExisting] = useState(mode === "edit");
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState<SaveState>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const isNews = postType === "News";
  const categoryOptions = isNews ? NEWS_CATEGORIES : PROJECT_FOCUS_AREAS;
  // Press coverage elsewhere: the website links straight out, so no body or gallery is needed.
  const isLinkOut = isNews && articleLink.trim() !== "";

  useEffect(() => {
    if (mode !== "edit" || !editId) return;
    let active = true;
    setLoadingExisting(true);

    const load =
      initialType === "News"
        ? getNews(editId).then((result) => ({ item: result.post, source: result.source, error: result.error }))
        : getProject(editId).then((result) => ({ item: result.project, source: result.source, error: result.error }));

    load.then(({ item, source, error }) => {
      if (!active) return;
      if (source === "error") {
        setLoadError(error ?? "Request failed");
        setLoadingExisting(false);
        return;
      }
      if (!item) {
        setNotFound(true);
        setLoadingExisting(false);
        return;
      }
      setTitle(item.title);
      setTagsInput((item.tags ?? []).join(", "));
      setCoverImageUrl(item.thumbnailUrl ?? null);
      setBody(item.body ?? "");
      setGalleryUrls(item.galleryUrls ?? []);
      if ("category" in item) {
        setCategory(item.category);
        setSummary(item.excerpt ?? "");
        setArticleLink(item.sourceUrl ?? "");
        setPublishedAt(item.publishedAt ?? todayIso());
        setCoverAlt(item.thumbnailAlt ?? "");
      } else {
        setCategory(item.focusArea);
        setOriginalExcerpt(item.summary);
        setStory(
          Object.fromEntries(
            Object.entries(EMPTY_PROJECT_STORY).map(([key, empty]) => [key, item[key as keyof ProjectStoryFields] ?? empty]),
          ) as ProjectStoryFields,
        );
      }
      setLoadingExisting(false);
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, editId]);

  function handleTypeChange(next: ContentType) {
    if (mode === "edit") return;
    setPostType(next);
    setCategory(next === "News" ? NEWS_CATEGORIES[0] : PROJECT_FOCUS_AREAS[0]);
  }

  async function handleSubmit(status: "Published" | "Draft") {
    if (!title.trim()) {
      setFormError("Add a title before saving.");
      return;
    }
    const link = isLinkOut ? normaliseArticleLink(articleLink) : null;
    if (isLinkOut && !link) {
      setFormError("The article link doesn't look like a web address — copy it from the browser's address bar.");
      return;
    }
    if (!isLinkOut && mode === "create" && !body.trim()) {
      setFormError(isNews ? "Write the body, or add a link to an article on another site." : "Add a body before saving.");
      return;
    }
    if (isNews && !publishedAt) {
      setFormError("Choose a publish date.");
      return;
    }
    setFormError(null);
    setSaving(status === "Published" ? "publish" : "draft");

    const tags = tagsInput
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    // Save calls throw when the backend rejects or can't be reached (outside the
    // dev-only mock fallback) — stay on the form so the admin's work isn't lost.
    try {
      if (isNews) {
        const newsInput: CreateNewsInput = {
          title,
          // Only what the editor wrote: an auto-filled summary repeats the article's first lines.
          excerpt: summary.trim(),
          category,
          tags,
          thumbnailUrl: coverImageUrl,
          thumbnailAlt: coverAlt.trim(),
          sourceUrl: link,
          galleryUrls,
          publishedAt,
          body,
          status,
        };
        if (mode === "edit" && editId) await updateNews(editId, newsInput);
        else await createNews(newsInput);
        router.push("/news");
      } else {
        const projectInput: CreateProjectInput = {
          ...story,
          title,
          summary: body.trim() ? deriveExcerpt(body) : originalExcerpt,
          focusArea: category as ProjectFocusArea,
          tags,
          thumbnailUrl: coverImageUrl,
          galleryUrls,
          body,
          status,
        };
        if (mode === "edit" && editId) await updateProject(editId, projectInput);
        else await createProject(projectInput);
        router.push("/projects");
      }
    } catch (error) {
      setFormError(`Couldn't save: ${errorMessage(error, "Save failed")}`);
      setSaving(null);
    }
  }

  const previewText = isNews ? summary.trim() : body.trim() ? deriveExcerpt(body) : originalExcerpt;
  const previewLink = isLinkOut ? normaliseArticleLink(articleLink) : null;

  if (mode === "edit" && loadError) {
    return (
      <div className="mt-3 flex min-h-0 flex-1 flex-col items-center justify-center text-center">
        <p role="alert" className="text-[15px] text-red-600">
          Couldn&apos;t load this {initialType === "News" ? "post" : "project"}: {loadError}
        </p>
      </div>
    );
  }

  if (mode === "edit" && notFound) {
    return (
      <div className="mt-3 flex min-h-0 flex-1 flex-col items-center justify-center text-center">
        <p className="text-[15px] text-neutral-500">
          That {initialType === "News" ? "post" : "project"} couldn&apos;t be found.
        </p>
      </div>
    );
  }

  return (
    <div className="flex mt-3 min-h-0 flex-1 flex-col">
      <div className="shrink-0">
        <h1 className="text-[22px] font-semibold text-neutral-900">{mode === "edit" ? "Edit Post" : "New Post"}</h1>
        <p className="mt-1 text-[15px] font-regular text-black">Write, preview, and publish to the IFWYD website.</p>
      </div>

      {formError && <p className="mt-2 shrink-0 text-[12px] font-medium text-red-600">{formError}</p>}

      {loadingExisting ? (
        <div className="mt-5 flex flex-1 items-center justify-center text-[13px] text-neutral-400">Loading...</div>
      ) : (
        // One row as tall as the space left (minmax(0,1fr)), so the form column can scroll
        // instead of being cut off; the preview column keeps its natural height.
        <div className="mt-5 grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_400px] grid-rows-[minmax(0,1fr)] gap-5">
          <div className="flex min-h-0 flex-col overflow-y-auto rounded-[10px] border border-neutral-200/80 bg-white p-6 shadow-sm">
            <label className="block">
              <span className={labelClass}>Post Type</span>
              <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-neutral-100 p-1">
                <button
                  type="button"
                  onClick={() => handleTypeChange("News")}
                  disabled={mode === "edit"}
                  className={cn(
                    "h-9 rounded-[10px] text-[12px] font-medium transition-colors disabled:cursor-not-allowed",
                    isNews ? "bg-ifwyd-brand text-white" : "text-neutral-500 hover:text-neutral-800",
                  )}
                >
                  News &amp; Updates
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeChange("Projects")}
                  disabled={mode === "edit"}
                  className={cn(
                    "h-9 rounded-[10px] text-[12px] font-medium transition-colors disabled:cursor-not-allowed",
                    !isNews ? "bg-ifwyd-brand text-white" : "text-neutral-500 hover:text-neutral-800",
                  )}
                >
                  Project
                </button>
              </div>
            </label>

            <label className="mt-5 block">
              <span className={labelClass}>Title</span>
              <input
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g stand rally against antiviolence"
                className={inputClass}
              />
            </label>

            {isNews && (
              <label className="mt-5 block">
                <span className={labelClass}>
                  Summary <span className="font-normal text-neutral-500">(optional)</span>
                </span>
                <textarea
                  value={summary}
                  onChange={(event) => setSummary(event.target.value)}
                  maxLength={SUMMARY_MAX}
                  rows={2}
                  placeholder="One or two sentences on what the story is about"
                  className="w-full resize-none rounded-[10px] bg-[#F5F5F5] px-4 py-3 text-[12px] font-light text-neutral-900 outline-none focus:ring-2 focus:ring-ifwyd-brand/20"
                />
                <span className={cn(hintClass, "flex justify-between gap-3")}>
                  <span>
                    The bold opening line on the article page, and the text shown when the story is shared. Leave it
                    empty rather than repeating the first lines of the body.
                  </span>
                  <span className={cn("shrink-0", summary.length > SUMMARY_TARGET && "font-medium text-amber-600")}>
                    {summary.length}/{SUMMARY_TARGET}
                  </span>
                </span>
              </label>
            )}

            <div className="mt-5 grid grid-cols-2 gap-4">
              <label className="block">
                <span className={labelClass}>{isNews ? "Category" : "Focus area"}</span>
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className={cn(inputClass, "appearance-none")}
                >
                  {categoryOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                {isNews && <span className={hintClass}>Matches the filter tabs on the website&apos;s News page.</span>}
              </label>

              {isNews ? (
                <label className="block">
                  <span className={labelClass}>Publish date</span>
                  <input
                    type="date"
                    value={publishedAt}
                    onChange={(event) => setPublishedAt(event.target.value)}
                    className={inputClass}
                  />
                  <span className={hintClass}>Shown on the story and sets its place in the news list.</span>
                </label>
              ) : (
                <label className="block">
                  <span className={labelClass}>
                    Project type <span className="font-normal text-neutral-500">(optional)</span>
                  </span>
                  <input
                    type="text"
                    value={story.kind}
                    onChange={(event) => updateStory("kind", event.target.value)}
                    maxLength={40}
                    placeholder="e.g. Relief, Advocacy, Skills"
                    className={inputClass}
                  />
                  <span className={hintClass}>Shown in the tag at the top of the project page, after the focus area.</span>
                </label>
              )}
            </div>

            {!isNews && (
              <label className="mt-5 block">
                <span className={labelClass}>Tags (comma separated)</span>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(event) => setTagsInput(event.target.value)}
                  placeholder="Bauchi, women"
                  className={inputClass}
                />
                <span className={hintClass}>Not shown on the website yet.</span>
              </label>
            )}

            {isNews && (
              <div className="mt-5 grid grid-cols-2 gap-4">
                <label className="block">
                  <span className={labelClass}>
                    Link to an article on another site <span className="font-normal text-neutral-500">(optional)</span>
                  </span>
                  <input
                    type="url"
                    value={articleLink}
                    onChange={(event) => setArticleLink(event.target.value)}
                    placeholder="https://punchng.com/..."
                    className={inputClass}
                  />
                  <span className={hintClass}>
                    For press coverage: readers go straight to this article, so no body is needed.
                  </span>
                </label>
                <label className="block">
                  <span className={labelClass}>Tags (comma separated)</span>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(event) => setTagsInput(event.target.value)}
                    placeholder="Bauchi, women"
                    className={inputClass}
                  />
                  <span className={hintClass}>Not shown on the website yet.</span>
                </label>
              </div>
            )}

            <div className="mt-5">
              <ImageUploadField
                label="Cover Image"
                kind="cover"
                value={coverImageUrl}
                onChange={setCoverImageUrl}
                hint="Shown on the post's card and at the top of its page. Landscape works best."
              />
              {isNews && coverImageUrl && (
                <label className="mt-3 block">
                  <span className={labelClass}>Cover image description</span>
                  <input
                    type="text"
                    value={coverAlt}
                    onChange={(event) => setCoverAlt(event.target.value)}
                    maxLength={300}
                    placeholder="e.g. Poster: End Violence in Our Homes — 16 Days of Activism, 1 December 2026"
                    className={inputClass}
                  />
                  <span className={hintClass}>
                    Read aloud to people using screen readers. If the image is a poster, include the words on it.
                  </span>
                </label>
              )}
            </div>

            {isLinkOut ? (
              <p className="mt-5 rounded-[10px] bg-[#F5F5F5] px-4 py-3 text-[12px] text-neutral-600">
                This post links to an article on another site, so the body and gallery aren&apos;t shown on the website.
                Remove the link to write the story here instead.
              </p>
            ) : (
              <>
                <div className="mt-5 flex min-h-[220px] flex-1 flex-col">
                  <span className={labelClass}>Body</span>
                  {/* Long bodies scroll inside the editor, so its toolbar stays in view. */}
                  <ContentEditor
                    content={body}
                    onChange={setBody}
                    toolbar="article"
                    className="max-h-[65vh] min-h-[220px] flex-1"
                  />
                </div>

                {!isNews && <ProjectDetails story={story} onChange={updateStory} />}

                <div className="mt-5">
                  <GalleryField
                    label="Gallery"
                    value={galleryUrls}
                    onChange={setGalleryUrls}
                    hint={`Extra photos shown in a Gallery section ${isNews ? "under the story" : "at the bottom of the project's page"}, in this order. Hover a photo to move or remove it.`}
                  />
                </div>
              </>
            )}

            <div className="mt-6 flex shrink-0 gap-3">
              <button
                type="button"
                onClick={() => handleSubmit("Published")}
                disabled={saving !== null}
                className="h-12 rounded-full bg-ifwyd-brand px-10 text-[14px] font-medium text-white transition-colors hover:bg-ifwyd-brand-dark disabled:opacity-60"
              >
                {saving === "publish" ? "Publishing..." : "Publish"}
              </button>
              <button
                type="button"
                onClick={() => handleSubmit("Draft")}
                disabled={saving !== null}
                className="h-12 rounded-full border border-neutral-300 bg-white px-6 text-[14px] font-medium text-neutral-900 transition-colors hover:bg-neutral-50 disabled:opacity-60"
              >
                {saving === "draft" ? "Saving..." : "Save as Draft"}
              </button>
            </div>
          </div>

          <div className="flex max-h-full min-w-0 flex-col self-start overflow-y-auto break-words rounded-[10px] border border-neutral-200/80 bg-white p-4 shadow-sm [overflow-wrap:anywhere]">
            <p className="flex items-center gap-1.5 text-[12px] text-neutral-500">
              <span className="h-1.5 w-1.5 rounded-full bg-ifwyd-brand" />
              Live preview — how it appears on the site
            </p>

            <div className="relative mt-3 h-[130px] shrink-0 overflow-hidden rounded-lg bg-ifwyd-brand/10">
              {coverImageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={resolveMediaUrl(coverImageUrl) ?? ""} alt={coverAlt} className="h-full w-full object-cover" />
              )}
            </div>

            <p className="mt-3 text-[12px] font-regular text-ifwyd-brand">
              {category}
              {!isNews && story.kind && <span> · {story.kind}</span>}
              {isNews && publishedAt && <span className="text-neutral-400"> · {formatDisplayDate(publishedAt)}</span>}
            </p>
            <p className={cn("mt-1 text-[14px] font-medium", title ? "text-neutral-900" : "text-neutral-400")}>
              {title || "Your post title appears here"}
            </p>
            <p className="mt-1.5 text-[11px] font-light leading-relaxed text-neutral-500">
              {previewText ||
                (isNews
                  ? "Add a summary to show it here, under the title."
                  : "Start typing the body and the summary will preview here exactly as readers will see it on the IFWYD website.")}
            </p>

            {previewLink && (
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-neutral-500">
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                Opens {hostOf(previewLink)}
              </p>
            )}

            {!isLinkOut && galleryUrls.length > 0 && (
              <div className="mt-4">
                <p className="text-[11px] font-medium text-neutral-500">
                  Gallery · {galleryUrls.length} photo{galleryUrls.length === 1 ? "" : "s"}
                </p>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {galleryUrls.slice(0, 8).map((url, index) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`${url}-${index}`}
                      src={resolveMediaUrl(url) ?? ""}
                      alt=""
                      className="aspect-[225/205] w-full rounded-md object-cover"
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="mt-3 flex justify-end">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ifwyd-brand text-white">
                <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const textareaClass =
  "w-full resize-none rounded-[10px] bg-[#F5F5F5] px-4 py-3 text-[12px] font-light text-neutral-900 outline-none focus:ring-2 focus:ring-ifwyd-brand/20";

/** Optional parts of the website's project page, laid out in the order the page shows them. */
function ProjectDetails({
  story,
  onChange,
}: {
  story: ProjectStoryFields;
  onChange: <K extends keyof ProjectStoryFields>(key: K, value: ProjectStoryFields[K]) => void;
}) {
  const text = (key: Exclude<keyof ProjectStoryFields, "featured" | "showOnHomepage">, label: string, placeholder: string, maxLength: number) => (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <input
        type="text"
        value={story[key]}
        onChange={(event) => onChange(key, event.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
        className={inputClass}
      />
    </label>
  );

  return (
    <section className="mt-6 rounded-[10px] border border-neutral-200/80 p-5">
      <h2 className="text-[13px] font-semibold text-neutral-900">Project page details</h2>
      <p className="mt-1 text-[11px] text-neutral-500">All optional — anything left empty is simply not shown.</p>

      <div className="mt-4 grid grid-cols-2 gap-4">
        {text("location", "Location", "e.g. Bauchi State", 120)}
        {text("period", "Period", "e.g. 2020, or Jan–Jun 2024", 120)}
        {text("peopleReached", "People reached", "e.g. 1,500 households", 120)}
        {text("partners", "Partners", "e.g. UNICEF, Bauchi State Ministry of Women Affairs", 300)}
      </div>
      <span className={hintClass}>The facts box beside the story.</span>

      <div className="mt-5">{text("outcomeHeading", "“What changed” heading", "e.g. What changed", 120)}</div>
      <label className="mt-3 block">
        <span className={labelClass}>“What changed” text</span>
        <textarea
          value={story.outcomeText}
          onChange={(event) => onChange("outcomeText", event.target.value)}
          maxLength={1500}
          rows={3}
          placeholder="e.g. Over 1,500 households received relief packs, and 200 women later joined our entrepreneurship programme."
          className={textareaClass}
        />
      </label>

      <label className="mt-5 block">
        <span className={labelClass}>Quote</span>
        <textarea
          value={story.quote}
          onChange={(event) => onChange("quote", event.target.value)}
          maxLength={600}
          rows={2}
          placeholder="Words from someone the project helped — with their permission"
          className={textareaClass}
        />
      </label>
      <div className="mt-3">{text("quoteAuthor", "Who said it", "e.g. Halima Adamu, Bauchi", 160)}</div>

      <div className="mt-5">{text("donateText", "Donate card line", "e.g. Your gift funds relief and recovery for vulnerable households.", 200)}</div>
      <span className={hintClass}>Shown on the donate card beside the story.</span>

      <div className="mt-4 border-t border-neutral-200/80 pt-2">
        <SettingsToggleRow
          label="Feature on the Projects page"
          description="Shown large at the top of the Projects page. Only one project can be featured — this replaces the current one."
          checked={story.featured}
          onChange={(value) => onChange("featured", value)}
        />
        <SettingsToggleRow
          label="Show on homepage"
          description="Listed in the projects section of the homepage."
          checked={story.showOnHomepage}
          onChange={(value) => onChange("showOnHomepage", value)}
        />
      </div>
    </section>
  );
}
