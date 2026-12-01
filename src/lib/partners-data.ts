export type Partner = {
  id: string;
  name: string;
  /** Image data URL or https URL; null shows the partner name on the website. */
  logoUrl: string | null;
  websiteUrl: string;
  /** Lower numbers show first. The homepage shows the first five. */
  sortOrder: number;
};

export type PartnerInput = Omit<Partner, "id">;

export const PARTNERS_PER_PAGE = 20;

/** Dev-only demo rows, used when the backend isn't running. */
export const mockPartners: Partner[] = [
  { id: "demo-1", name: "Sample Partner", logoUrl: null, websiteUrl: "", sortOrder: 0 },
];
