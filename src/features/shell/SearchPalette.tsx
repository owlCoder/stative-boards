"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/controls";
import { Icon, type IconName } from "@/components/ui/icons";
import { Dialog } from "@/components/ui/overlay";
import type { ProjectDto, SearchHit } from "@/domain/types";
import { taskHref } from "@/features/mywork/task-href";
import { useI18n } from "@/i18n/I18nProvider";
import { searchTasksAction } from "@/lib/actions/search.actions";

interface Result {
  id: string;
  group: string;
  icon: IconName;
  label: string;
  detail?: string;
  href: string;
}

/** Jump to a project, a task or a page. Opens with Ctrl+K (⌘K). */
export function SearchPalette({ open, onClose, projects }: { open: boolean; onClose: () => void; projects: ProjectDto[] }) {
  const { dict } = useI18n();
  return (
    <Dialog open={open} onClose={onClose} title={dict.search.title}>
      <SearchBody projects={projects} onClose={onClose} />
    </Dialog>
  );
}

function SearchBody({ projects, onClose }: { projects: ProjectDto[]; onClose: () => void }) {
  const router = useRouter();
  const { dict } = useI18n();
  const t = dict.search;
  const [query, setQuery] = useState("");
  const [tasks, setTasks] = useState<{ query: string; hits: SearchHit[] }>({ query: "", hits: [] });
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const needle = query.trim().toLocaleLowerCase();

  useEffect(() => {
    if (needle.length < 2) return;
    let stale = false;
    const timer = window.setTimeout(async () => {
      const result = await searchTasksAction(needle).catch(() => null);
      if (!stale && result?.ok) setTasks({ query: needle, hits: result.data });
    }, 180);
    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [needle]);

  const matches = (text: string) => !needle || text.toLocaleLowerCase().includes(needle);
  const pages: { label: string; icon: IconName; href: string }[] = [
    { label: dict.nav.myWork, icon: "check", href: "/my-work" },
    { label: dict.nav.account, icon: "user", href: "/account" },
    { label: dict.nav.trash, icon: "trash", href: "/trash" },
    { label: dict.nav.about, icon: "info", href: "/about" },
  ];
  const results: Result[] = [
    ...(needle.length >= 2 && tasks.query === needle ? tasks.hits : []).map((task) => ({
      id: task.id,
      group: t.tasks,
      icon: "board" as const,
      label: task.title,
      detail: `${task.key} · ${task.projectName}`,
      href: taskHref(task),
    })),
    ...projects
      .filter((project) => matches(`${project.key} ${project.name}`))
      .map((project) => ({
        id: project.id,
        group: t.projects,
        icon: "folder" as const,
        label: project.name,
        detail: project.key,
        href: `/projects/${project.id}/board`,
      })),
    ...pages.filter((page) => matches(page.label)).map((page) => ({ id: page.href, group: t.pages, ...page })),
  ];
  const at = Math.min(active, Math.max(0, results.length - 1));

  const go = (result: Result) => {
    onClose();
    router.push(result.href);
  };

  const keys = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = Math.max(0, Math.min(results.length - 1, at + (event.key === "ArrowDown" ? 1 : -1)));
      setActive(next);
      list.current?.querySelectorAll("[role=option]")[next]?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && results[at]) {
      event.preventDefault();
      go(results[at]);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Input
        icon="search"
        role="combobox"
        aria-label={t.title}
        aria-expanded="true"
        aria-controls="search-results"
        aria-activedescendant={results[at] ? `search-${results[at].id}` : undefined}
        placeholder={t.placeholder}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={keys}
        maxLength={100}
        autoFocus
      />
      <div ref={list} id="search-results" role="listbox" aria-label={t.title} className="flex max-h-[50dvh] min-h-32 flex-col gap-0.5 overflow-y-auto">
        {results.length === 0 && <p className="py-8 text-center text-[13px] text-mute">{t.empty}</p>}
        {results.map((result, index) => (
          <div key={result.id} role="presentation">
            {result.group !== results[index - 1]?.group && (
              <p role="presentation" className="px-2.5 pt-2 pb-1 text-[11.5px] font-semibold text-mute">{result.group}</p>
            )}
            <button
              type="button"
              id={`search-${result.id}`}
              role="option"
              aria-selected={index === at}
              tabIndex={-1}
              onMouseMove={() => setActive(index)}
              onClick={() => go(result)}
              className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left ${index === at ? "bg-sunk" : ""}`}
            >
              <Icon name={result.icon} className="text-mute" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{result.label}</span>
                {result.detail && <span className="block truncate font-mono text-[11.5px] text-mute">{result.detail}</span>}
              </span>
              {index === at && <Icon name="arrow" size={16} />}
            </button>
          </div>
        ))}
      </div>
      <p className="text-xs text-mute">{t.hint}</p>
    </div>
  );
}
