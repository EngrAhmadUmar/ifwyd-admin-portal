export type ProjectStatus = "Draft" | "Published";
export type ProjectFocusArea = "Education" | "Protection" | "Women" | "Youth";

/** Optional story fields for the website's project page; empty hides that part. */
export type ProjectStoryFields = {
  /** Shown in the hero tag after the focus area, e.g. "Relief". */
  kind: string;
  /** The "What changed" block. */
  outcomeHeading: string;
  outcomeText: string;
  quote: string;
  quoteAuthor: string;
  /** Facts sidebar. */
  location: string;
  period: string;
  peopleReached: string;
  partners: string;
  /** The line on the donate card beside the story. */
  donateText: string;
  /** The Projects page's featured project (only one at a time). */
  featured: boolean;
  /** Listed in the homepage's projects section. */
  showOnHomepage: boolean;
};

export const EMPTY_PROJECT_STORY: ProjectStoryFields = {
  kind: "",
  outcomeHeading: "",
  outcomeText: "",
  quote: "",
  quoteAuthor: "",
  location: "",
  period: "",
  peopleReached: "",
  partners: "",
  donateText: "",
  featured: false,
  showOnHomepage: false,
};

export type Project = Partial<ProjectStoryFields> & {
  id: string;
  title: string;
  slug: string;
  summary: string;
  focusArea: ProjectFocusArea;
  status: ProjectStatus;
  updatedDate: string;
  tags?: string[];
  thumbnailUrl?: string | null;
  /** Extra photos for the Gallery section at the bottom of the project's page. */
  galleryUrls?: string[];
  body?: string;
};

export const PROJECTS_PER_PAGE = 10;

export const PROJECT_FOCUS_AREAS: ProjectFocusArea[] = ["Education", "Protection", "Women", "Youth"];

function formatToday(): string {
  return new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Adds a project to the in-memory mock list (dev-only, no backend yet). */
export function createMockProject(input: {
  title: string;
  summary: string;
  focusArea: ProjectFocusArea;
  tags: string[];
  thumbnailUrl: string | null;
  galleryUrls?: string[];
  body: string;
  status: ProjectStatus;
} & Partial<ProjectStoryFields>): Project {
  const project: Project = {
    ...input,
    id: `local-${Date.now()}`,
    title: input.title,
    slug: slugify(input.title),
    summary: input.summary,
    focusArea: input.focusArea,
    status: input.status,
    updatedDate: formatToday(),
    tags: input.tags,
    thumbnailUrl: input.thumbnailUrl,
    galleryUrls: input.galleryUrls ?? [],
    body: input.body,
  };
  mockProjects.unshift(project);
  return project;
}

export function getMockProject(id: string): Project | null {
  return mockProjects.find((project) => project.id === id) ?? null;
}

export function updateMockProject(
  id: string,
  patch: Partial<{
    title: string;
    summary: string;
    focusArea: ProjectFocusArea;
    tags: string[];
    thumbnailUrl: string | null;
    galleryUrls: string[];
    body: string;
    status: ProjectStatus;
  }>,
): Project | null {
  const project = getMockProject(id);
  if (!project) return null;
  Object.assign(project, patch);
  return project;
}

export const mockProjects: Project[] = [
  { id: "1", title: "16 Days of Activism", slug: "16-days-of-activism", summary: "Annual campaign against gender-based violence across host communities.", focusArea: "Protection", status: "Published", updatedDate: "Jul 15, 2026" },
  { id: "2", title: "Food Drive", slug: "food-drive", summary: "Quarterly food distribution for vulnerable households.", focusArea: "Youth", status: "Published", updatedDate: "Jun 30, 2026" },
  { id: "3", title: "Skill Acquisition", slug: "skill-acquisition", summary: "Vocational training in tailoring, catering, and digital skills for young women.", focusArea: "Women", status: "Published", updatedDate: "Jun 12, 2026" },
  { id: "4", title: "Social Entrepreneurship", slug: "social-entrepreneurship", summary: "Seed grants and mentorship for youth-led small businesses.", focusArea: "Youth", status: "Draft", updatedDate: "May 28, 2026" },
  { id: "5", title: "Girls in STEM", slug: "girls-in-stem", summary: "After-school STEM clubs for girls in underserved schools.", focusArea: "Education", status: "Draft", updatedDate: "May 2, 2026" },
];
