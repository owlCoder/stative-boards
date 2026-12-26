import type { ReactNode } from "react";

export function Page({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="w-full max-w-[1440px] px-4 py-4 sm:px-5">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[21px] font-semibold tracking-tight">{title}</h1>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}
