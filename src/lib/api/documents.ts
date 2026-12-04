import { mockDocuments, type SiteDocument, type SiteDocumentInput } from "@/lib/documents-data";
import { createCrudApi } from "./crud";

export const documentsApi = createCrudApi<SiteDocument, SiteDocumentInput>({
  scope: "documents",
  path: "/api/admin/documents",
  mock: mockDocuments,
  fromInput: (input, id) => ({ ...input, id, sizeLabel: null, isPdf: input.url.toLowerCase().endsWith(".pdf") }),
});
