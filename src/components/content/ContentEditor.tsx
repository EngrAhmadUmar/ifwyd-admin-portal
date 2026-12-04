"use client";

import { MediaPickerModal } from "@/components/media/MediaPickerModal";
import { errorMessage } from "@/lib/api/fallback";
import { uploadMediaFile } from "@/lib/api/media";
import { ACCEPTED_IMAGE_TYPES, prepareImage } from "@/lib/image-upload";
import { cn } from "@/lib/utils";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  LoaderCircle,
  Strikethrough,
  TextQuote,
  Underline,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type ContentEditorProps = {
  content: string;
  onChange: (html: string) => void;
  className?: string;
  disabled?: boolean;
  /**
   * "article" (news/project bodies): headings, lists, quotes and images too —
   * the website styles all of these inside an article.
   * "basic" (Site Content): inline formatting only; those blocks show as plain paragraphs.
   */
  toolbar?: "article" | "basic";
};

type InlineCommand = "bold" | "italic" | "underline" | "strikeThrough";
type BlockTag = "h2" | "h3" | "blockquote";
type ListCommand = "insertUnorderedList" | "insertOrderedList";

type ToolbarButton =
  | { kind: "inline"; command: InlineCommand; icon: LucideIcon; label: string }
  | { kind: "block"; tag: BlockTag; icon: LucideIcon; label: string }
  | { kind: "list"; command: ListCommand; icon: LucideIcon; label: string }
  | { kind: "link"; icon: LucideIcon; label: string }
  | { kind: "image"; icon: LucideIcon; label: string };

const INLINE: ToolbarButton[] = [
  { kind: "inline", command: "bold", icon: Bold, label: "Bold" },
  { kind: "inline", command: "italic", icon: Italic, label: "Italic" },
  { kind: "inline", command: "underline", icon: Underline, label: "Underline" },
  { kind: "inline", command: "strikeThrough", icon: Strikethrough, label: "Strikethrough" },
  { kind: "link", icon: Link2, label: "Insert link" },
];

const TOOLBARS: Record<"article" | "basic", ToolbarButton[][]> = {
  article: [
    [
      { kind: "block", tag: "h2", icon: Heading2, label: "Heading" },
      { kind: "block", tag: "h3", icon: Heading3, label: "Subheading" },
    ],
    INLINE,
    [
      { kind: "list", command: "insertUnorderedList", icon: List, label: "Bullet list" },
      { kind: "list", command: "insertOrderedList", icon: ListOrdered, label: "Numbered list" },
      { kind: "block", tag: "blockquote", icon: TextQuote, label: "Quote" },
    ],
    [{ kind: "image", icon: ImagePlus, label: "Insert image" }],
  ],
  basic: [INLINE],
};

function escapeAttribute(value: string) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Accepts "example.org/page" too; refuses anything but web and email links. */
function normaliseLink(input: string): string | null {
  const value = input.trim();
  if (!value) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function currentBlockTag(): string {
  return String(document.queryCommandValue("formatBlock") || "").toLowerCase().replace(/[<>]/g, "");
}

export function ContentEditor({ content, onChange, className, disabled = false, toolbar = "basic" }: ContentEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const syncingRef = useRef(false);
  // Where the cursor was when the image menu opened (focus moves to the menu/modal).
  const savedRangeRef = useRef<Range | null>(null);
  const [active, setActive] = useState<Set<string>>(new Set());
  const [imageMenuOpen, setImageMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || syncingRef.current) return;
    if (editor.innerHTML !== content) {
      editor.innerHTML = content;
    }
  }, [content]);

  const emitChange = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    syncingRef.current = true;
    onChange(editor.innerHTML);
    queueMicrotask(() => {
      syncingRef.current = false;
    });
  }, [onChange]);

  /** Highlights the toolbar buttons that apply where the cursor is. */
  const refreshActive = useCallback(() => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection?.anchorNode || !editor.contains(selection.anchorNode)) return;
    const next = new Set<string>();
    for (const command of ["bold", "italic", "underline", "strikeThrough", "insertUnorderedList", "insertOrderedList"]) {
      if (document.queryCommandState(command)) next.add(command);
    }
    next.add(`block:${currentBlockTag()}`);
    setActive(next);
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", refreshActive);
    return () => document.removeEventListener("selectionchange", refreshActive);
  }, [refreshActive]);

  function focusEditor() {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    // New lines become <p> paragraphs (the browser default is <div>).
    document.execCommand("defaultParagraphSeparator", false, "p");
  }

  function run(button: ToolbarButton) {
    if (disabled) return;
    focusEditor();

    switch (button.kind) {
      case "inline":
      case "list":
        document.execCommand(button.command);
        break;
      case "block":
        // Clicking an active heading/quote turns it back into a normal paragraph.
        document.execCommand("formatBlock", false, currentBlockTag() === button.tag ? "p" : button.tag);
        break;
      case "link": {
        const input = window.prompt("Link address (e.g. https://example.org)");
        if (input === null) return;
        const href = normaliseLink(input);
        if (!href) {
          window.alert("That doesn't look like a web or email address.");
          return;
        }
        document.execCommand("createLink", false, href);
        break;
      }
      case "image": {
        const selection = window.getSelection();
        const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
        savedRangeRef.current =
          range && editorRef.current?.contains(range.commonAncestorContainer) ? range.cloneRange() : null;
        setImageError(null);
        setImageMenuOpen((open) => !open);
        return;
      }
    }
    emitChange();
    refreshActive();
  }

  function insertImage(url: string) {
    const editor = editorRef.current;
    if (!editor) return;
    const description = window.prompt("Describe this image for people using screen readers (optional)") ?? "";
    focusEditor();
    const selection = window.getSelection();
    selection?.removeAllRanges();
    if (savedRangeRef.current) {
      selection?.addRange(savedRangeRef.current);
    } else {
      // No cursor in the editor yet: add the image at the end.
      const end = document.createRange();
      end.selectNodeContents(editor);
      end.collapse(false);
      selection?.addRange(end);
    }
    document.execCommand(
      "insertHTML",
      false,
      `<img src="${escapeAttribute(url)}" alt="${escapeAttribute(description.trim())}"><p><br></p>`,
    );
    emitChange();
  }

  async function handleImageFile(file: File | undefined) {
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (!file) return;
    setImageMenuOpen(false);
    setImageError(null);
    setUploading(true);
    try {
      const prepared = await prepareImage(file, "cover");
      const item = await uploadMediaFile(prepared, prepared.name);
      insertImage(item.url);
    } catch (error) {
      setImageError(`Couldn't upload: ${errorMessage(error, "Upload failed")}`);
    } finally {
      setUploading(false);
    }
  }

  const groups = TOOLBARS[toolbar];

  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col overflow-hidden rounded-[10px] border border-neutral-200/80 bg-white shadow-sm",
        className,
      )}
    >
      <div className="relative flex shrink-0 flex-wrap items-center gap-1 border-b border-neutral-200/80 bg-[#FAFAFA] px-4 py-2.5">
        {groups.map((group, groupIndex) => (
          <div key={groupIndex} className={cn("flex items-center gap-1", groupIndex > 0 && "border-l border-neutral-200 pl-1")}>
            {group.map((button) => {
              const key =
                button.kind === "inline" || button.kind === "list"
                  ? button.command
                  : button.kind === "block"
                    ? `block:${button.tag}`
                    : button.kind;
              const isActive = active.has(key);
              const Icon = button.kind === "image" && uploading ? LoaderCircle : button.icon;
              return (
                <button
                  key={key}
                  type="button"
                  // Keep the text selection in the editor while clicking the toolbar.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => run(button)}
                  disabled={disabled || (button.kind === "image" && uploading)}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-md transition-colors disabled:opacity-40",
                    isActive
                      ? "bg-ifwyd-brand/10 text-ifwyd-brand"
                      : "text-neutral-500 hover:bg-neutral-200/60 hover:text-neutral-900",
                  )}
                  aria-label={button.label}
                  aria-pressed={button.kind === "image" || button.kind === "link" ? undefined : isActive}
                  title={button.label}
                >
                  <Icon className={cn("h-4 w-4", button.kind === "image" && uploading && "animate-spin")} strokeWidth={2} />
                </button>
              );
            })}
          </div>
        ))}

        {imageMenuOpen && (
          <div className="absolute right-4 top-full z-20 mt-1 w-52 rounded-lg border border-neutral-200 bg-white p-1 shadow-lg">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="block w-full rounded-md px-3 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-100"
            >
              Upload an image
            </button>
            <button
              type="button"
              onClick={() => {
                setImageMenuOpen(false);
                setPickerOpen(true);
              }}
              className="block w-full rounded-md px-3 py-2 text-left text-[13px] text-neutral-800 hover:bg-neutral-100"
            >
              Choose from library
            </button>
          </div>
        )}
        {imageError && <p className="w-full pt-1 text-[12px] font-medium text-red-600">{imageError}</p>}
      </div>

      <div
        ref={editorRef}
        contentEditable={!disabled}
        suppressContentEditableWarning
        onInput={emitChange}
        onFocus={() => {
          document.execCommand("defaultParagraphSeparator", false, "p");
          setImageMenuOpen(false);
        }}
        className={cn(
          "content-editor min-h-0 flex-1 overflow-y-auto px-6 py-5 text-[15px] font-light leading-7 text-neutral-900 outline-none",
          disabled && "opacity-60",
        )}
      />

      {toolbar === "article" && (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES}
            onChange={(event) => handleImageFile(event.target.files?.[0])}
            className="hidden"
          />
          <MediaPickerModal open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={(item) => insertImage(item.url)} />
        </>
      )}
    </div>
  );
}
