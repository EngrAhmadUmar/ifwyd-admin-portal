/** Reports go under "Reports" on the website's Resources page; "Policy" under "Policies". */
export const DOCUMENT_CATEGORIES = ["Annual report", "Financial report", "Programmatic report", "Policy"] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export type SiteDocument = {
  id: string;
  title: string;
  category: DocumentCategory;
  /** Shown on policy cards. */
  description: string;
  /** A Media Library PDF, or a link to a web page. */
  url: string;
  year: number | null;
  sortOrder: number;
  /** Known when `url` is a Media Library file. */
  sizeLabel?: string | null;
  isPdf?: boolean;
};

export type SiteDocumentInput = Omit<SiteDocument, "id" | "sizeLabel" | "isPdf">;

export const DOCUMENTS_PER_PAGE = 20;

/** Dev-only demo rows, used when the backend isn't running. */
export const mockDocuments: SiteDocument[] = [
  {
    id: "demo-1",
    title: "Sample Annual Report",
    category: "Annual report",
    description: "",
    url: "https://example.org/sample-report.pdf",
    year: 2025,
    sortOrder: 0,
    sizeLabel: "1.2 MB",
    isPdf: true,
  },
];
