import { TeamMemberForm } from "@/components/team/TeamMemberForm";

export default async function EditTeamMemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TeamMemberForm mode="edit" editId={id} />;
}
