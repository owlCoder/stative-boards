import { redirect } from "next/navigation";
import { ResetForm } from "@/features/auth/ResetForm";

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token || !/^[A-Za-z0-9_-]{1,200}$/.test(token)) redirect("/forgot");
  return <ResetForm token={token} />;
}
