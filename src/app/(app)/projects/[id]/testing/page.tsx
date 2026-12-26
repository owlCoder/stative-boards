import { qaService } from "@/application/qa.service";
import { TestingView } from "@/features/qa/TestingView";
import { requireProjectPageAccess } from "@/lib/project-access";

export default async function TestingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { canEdit, canManage } = await requireProjectPageAccess(id);
  const [sessions, assignments] = await Promise.all([qaService.listForTested(id), qaService.listForTester(id)]);
  return (
    <TestingView
      projectId={id}
      sessions={sessions}
      assignments={assignments}
      canEdit={canEdit}
      canManage={canManage}
      today={new Date().toLocaleDateString("sv-SE")}
    />
  );
}
