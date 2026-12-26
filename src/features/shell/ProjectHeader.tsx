"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/icons";
import type { ProjectDto } from "@/domain/types";
import { useI18n } from "@/i18n/I18nProvider";

export function ProjectHeader({ project }: { project: Pick<ProjectDto, "id" | "name" | "role"> }) {
  const { dict } = useI18n();
  const t = dict.nav;
  const pathname = usePathname();
  const tabs: { segment: string; label: string; icon: IconName }[] = [
    { segment: "board", label: t.board, icon: "board" },
    { segment: "backlog", label: t.backlog, icon: "list" },
    { segment: "sprints", label: t.sprints, icon: "sprint" },
    { segment: "testing", label: t.testing, icon: "bug" },
    { segment: "activity", label: t.activity, icon: "activity" },
    { segment: "settings", label: t.settings, icon: "sliders" },
  ];
  return (
    <header className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 pt-4 pb-3 sm:px-5">
      <h1 className="truncate text-[21px] font-semibold tracking-tight">{project.name}</h1>
      <nav aria-label={t.views} className="flex max-w-full gap-0.5 overflow-x-auto rounded-xl bg-sunk p-1">
        {tabs.map((tab) => {
          const active = pathname.startsWith(`/projects/${project.id}/${tab.segment}`);
          return (
            <Link
              key={tab.segment}
              href={`/projects/${project.id}/${tab.segment}`}
              aria-current={active ? "page" : undefined}
              className={`flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[13px] font-medium ${active ? "bg-raise shadow-card" : "text-mute hover:text-ink"}`}
            >
              <Icon name={tab.icon} size={16} />
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
