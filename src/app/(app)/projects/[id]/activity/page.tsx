import { ActivityView } from "@/features/board/ActivityView";

export default async function ActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ActivityView projectId={id} today={new Date().toLocaleDateString("sv-SE")} />;
}
