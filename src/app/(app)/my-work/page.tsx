import { boardService } from "@/application/board.service";
import { MyWorkView } from "@/features/mywork/MyWorkView";
import { requirePageSession } from "@/lib/guards";

export default async function MyWorkPage() {
  const { user } = await requirePageSession();
  const items = await boardService.myWork(user.id);
  return <MyWorkView items={items} today={new Date().toLocaleDateString("sv-SE")} />;
}
