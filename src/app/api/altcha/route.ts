import { createBotChallenge } from "@/lib/bot-check";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await createBotChallenge(), { headers: { "Cache-Control": "no-store" } });
}
