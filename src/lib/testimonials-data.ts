export type Testimonial = {
  id: string;
  quote: string;
  name: string;
  /** e.g. "Skill Acquisition Programme, Toro". */
  role: string;
  photoUrl: string | null;
  /** Longer text, shown only for the featured Story of Change. */
  story: string;
  /** Shown large as the "Story of Change" on the Our Impact page (only one at a time). */
  featured: boolean;
  sortOrder: number;
};

export type TestimonialInput = Omit<Testimonial, "id">;

export const TESTIMONIALS_PER_PAGE = 20;

/** Dev-only demo rows, used when the backend isn't running. Not real people. */
export const mockTestimonials: Testimonial[] = [
  {
    id: "demo-1",
    quote: "Sample quote — replace with a real participant's words.",
    name: "Sample Participant",
    role: "Programme name (sample)",
    photoUrl: null,
    story: "",
    featured: false,
    sortOrder: 0,
  },
];
