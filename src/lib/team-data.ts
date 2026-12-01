/** Tabs on the website's About → Our Team section, in display order. */
export const TEAM_GROUPS = ["Founders", "Staff", "Board of Trustees"] as const;
export type TeamGroup = (typeof TEAM_GROUPS)[number];

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  group: TeamGroup;
  /** Image data URL or https URL; null shows initials on the website. */
  photoUrl: string | null;
  linkedin: string;
  email: string;
  /** Lower numbers show first within a group. */
  sortOrder: number;
};

export type TeamMemberInput = Omit<TeamMember, "id">;

export const TEAM_PER_PAGE = 20;

/** Dev-only demo rows, used when the backend isn't running. Not real people. */
export const mockTeamMembers: TeamMember[] = [
  { id: "demo-1", name: "Demo Member", role: "Founder (sample)", group: "Founders", photoUrl: null, linkedin: "", email: "", sortOrder: 0 },
  { id: "demo-2", name: "Sample Staff", role: "Programme Lead (sample)", group: "Staff", photoUrl: null, linkedin: "", email: "", sortOrder: 0 },
];
