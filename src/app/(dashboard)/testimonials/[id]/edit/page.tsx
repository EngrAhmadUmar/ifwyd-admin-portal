import { TestimonialForm } from "@/components/testimonials/TestimonialForm";

export default async function EditTestimonialPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TestimonialForm mode="edit" editId={id} />;
}
