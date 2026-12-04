import { DocumentForm } from "@/components/documents/DocumentForm";

export default async function EditDocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DocumentForm mode="edit" editId={id} />;
}
