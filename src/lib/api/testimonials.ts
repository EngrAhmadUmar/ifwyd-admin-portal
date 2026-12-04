import { mockTestimonials, type Testimonial, type TestimonialInput } from "@/lib/testimonials-data";
import { createCrudApi } from "./crud";

export const testimonialsApi = createCrudApi<Testimonial, TestimonialInput>({
  scope: "testimonials",
  path: "/api/admin/testimonials",
  mock: mockTestimonials,
  fromInput: (input, id) => ({ ...input, id }),
});
