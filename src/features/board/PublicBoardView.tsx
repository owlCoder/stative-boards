"use client";

import { BoardsLogo } from "@/components/ui/logo";
import { Avatar, Mono, Priority, StateGlyph } from "@/components/ui/display";
import { useI18n } from "@/i18n/I18nProvider";
import type { PublicBoardColumn, PublicStory } from "./public-board";

function Story({ story, fraction }: { story: PublicStory; fraction: number }) {
  const { dict } = useI18n();
  return (
    <details className="rounded-xl border border-line bg-surf p-3">
      <summary className="flex flex-col gap-2">
        <span className="flex items-center gap-2">
          <StateGlyph fraction={fraction} />
          <Mono>{story.key}</Mono>
          <span className="ml-auto">
            <Priority level={story.priority} label={`${dict.story.priority}: ${dict.story[story.priority]}`} />
          </span>
        </span>
        <span className="text-[13.5px] leading-snug font-medium">{story.title}</span>
        <span className="flex items-center justify-end gap-2">
          {story.estimatedHours !== null && <Mono>{story.estimatedHours} h</Mono>}
          {story.assigneeName && <Avatar name={story.assigneeName} size={22} />}
        </span>
      </summary>
      <div className="mt-2 flex flex-col gap-2 border-t border-line pt-2 text-[13px]">
        <p className="whitespace-pre-wrap text-mute">{story.description || dict.story.noDescription}</p>
        {story.tasks.length > 0 && (
          <ul className="flex flex-col gap-1">
            {story.tasks.map((task) => (
              <li key={task.id} className="flex items-center gap-2">
                <StateGlyph fraction={task.done ? 1 : 0} size={13} />
                {task.title}
              </li>
            ))}
          </ul>
        )}
        {story.comments.map((comment) => (
          <p key={comment.id} className="rounded-lg bg-sunk px-2.5 py-1.5 break-words">
            <strong>{comment.authorName}</strong> <span className="text-mute">· {comment.createdAt}</span>
            <br />
            {comment.body}
          </p>
        ))}
      </div>
    </details>
  );
}

export function PublicBoardView({ title, columns, backlog }: {
  title: string;
  columns: PublicBoardColumn[];
  backlog: PublicStory[];
}) {
  const { dict } = useI18n();
  const t = dict.publicBoard;
  const sections = [...columns, { id: "backlog", name: t.backlog, stories: backlog }];
  return (
    <main className="min-h-dvh px-4 py-4 sm:px-6">
      <header className="mb-4 flex items-center gap-3">
        <BoardsLogo size={36} />
        <div>
          <h1 className="text-[21px] font-semibold tracking-tight">{title}</h1>
          <p className="text-xs text-mute">{t.subtitle}</p>
        </div>
      </header>
      <div className="grid items-start gap-3 md:auto-cols-[minmax(220px,1fr)] md:grid-flow-col md:overflow-x-auto">
        {sections.map((section, index) => (
          <section key={section.id} aria-label={section.name} className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 px-1 text-[13px] font-semibold">
              {section.name} <Mono>{section.stories.length}</Mono>
            </h2>
            {section.stories.length === 0 && <p className="px-1 text-xs text-mute">{t.empty}</p>}
            {section.stories.map((story) => (
              <Story
                key={story.id}
                story={story}
                fraction={section.id === "backlog" || index === 0 ? 0 : index === columns.length - 1 ? 1 : 0.5}
              />
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}
