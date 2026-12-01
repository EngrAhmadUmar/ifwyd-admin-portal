import { mockTeamMembers, type TeamMember, type TeamMemberInput } from "@/lib/team-data";
import { createCrudApi } from "./crud";

export const teamApi = createCrudApi<TeamMember, TeamMemberInput>({
  scope: "team",
  path: "/api/admin/team",
  mock: mockTeamMembers,
  fromInput: (input, id) => ({ ...input, id }),
});
