import Link from "next/link";
import { BoardsLogo } from "@/components/ui/logo";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <BoardsLogo size={64} />
      <h1 className="text-2xl font-semibold tracking-tight">404</h1>
      <Link href="/" className="text-sm font-semibold underline">Stative Boards</Link>
    </main>
  );
}
