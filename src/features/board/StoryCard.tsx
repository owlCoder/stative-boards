"use client";

import { Avatar, Mono, Priority, StateGlyph } from "@/components/ui/display";
import { Icon } from "@/components/ui/icons";
import type { StoryDto, StoryTaskDto } from "@/domain/types";
import { useI18n } from "@/i18n/I18nProvider";
import { LabelChip } from "@/features/labels/LabelChip";

interface StoryCardProps {
  story: StoryDto;
  fraction: number;
  /** Checklist of the story; shown on cards that are in progress. */
  steps?: StoryTaskDto[];
  /** One-line form used in the Done column. */
  compact?: boolean;
}

export function BugMark() {
  const { dict } = useI18n();
  return (
    <span className="flex items-center gap-1 rounded-md bg-orabg px-1.5 py-0.5 text-[11px] font-semibold text-ora">
      <Icon name="bug" size={13} />
      {dict.testing.bug}
    </span>
  );
}

function Steps({ steps }: { steps: StoryTaskDto[] }) {
  // The last finished step for context, then what comes next.
  const open = steps.filter((step) => !step.done).slice(0, 2);
  const shown = [...steps.filter((step) => step.done).slice(-1), ...open];
  return (
    <ul className="flex flex-col gap-1.5 rounded-lg bg-sunk px-2.5 py-2">
      {shown.map((step) => (
        <li key={step.id} className={`flex items-center gap-2 text-[12.5px] ${step.done ? "text-mute" : ""}`}>
          <StateGlyph fraction={step.done ? 1 : 0} size={13} />
          <span className="truncate">{step.title}</span>
        </li>
      ))}
    </ul>
  );
}

export function StoryCard({ story, fraction, steps, compact }: StoryCardProps) {
  const { dict } = useI18n();
  const priority = <Priority level={story.priority} label={`${dict.story.priority}: ${dict.story[story.priority]}`} />;

  if (compact) {
    return (
      <div className="flex gap-2.5 rounded-xl border border-line px-3 py-2.5">
        <StateGlyph fraction={fraction} />
        <div className="min-w-0">
          <p className="text-[13px] leading-snug text-mute">{story.title}</p>
          <Mono className="mt-1 block">{story.key}{story.assigneeName ? ` · ${story.assigneeName}` : ""}</Mono>
        </div>
      </div>
    );
  }

  const detailed = steps && steps.length > 0;
  return (
    <article className={`flex flex-col gap-2.5 rounded-xl border bg-surf p-3 shadow-card ${detailed ? "border-progress" : "border-line"}`}>
      <div className="flex items-center gap-2">
        {fraction > 0 && <StateGlyph fraction={fraction} />}
        <Mono>{story.key}</Mono>
        {story.type === "bug" && <BugMark />}
        <span className="ml-auto">{priority}</span>
      </div>
      <h3 className={`leading-snug font-medium ${detailed ? "text-[15px]" : "text-[13.5px]"}`}>{story.title}</h3>
      {story.labels.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {story.labels.map((label) => <LabelChip key={label.id} label={label} />)}
        </div>
      )}
      {detailed && (
        <>
          <div className="flex gap-0.5">
            {steps.map((step, index) => (
              <span key={step.id} className={`h-1 flex-1 rounded-full ${index < story.tasksDone ? "bg-progress" : "bg-line"}`} />
            ))}
          </div>
          <Steps steps={steps} />
        </>
      )}
      <div className="flex items-center gap-3 text-mute">
        {story.commentCount > 0 && (
          <span className="flex items-center gap-1">
            <Icon name="chat" size={15} />
            <Mono>{story.commentCount}</Mono>
          </span>
        )}
        {story.taskCount > 0 && (
          <span className="flex items-center gap-1">
            <Icon name="check" size={15} />
            <Mono>{story.tasksDone}/{story.taskCount}</Mono>
          </span>
        )}
        {story.attachmentCount > 0 && (
          <span className="flex items-center gap-1">
            <Icon name="paperclip" size={15} />
            <Mono>{story.attachmentCount}</Mono>
          </span>
        )}
        <span className="ml-auto flex items-center gap-2">
          {story.estimatedHours !== null && <Mono>{story.estimatedHours} h</Mono>}
          {story.assigneeName && <Avatar name={story.assigneeName} size={22} />}
        </span>
      </div>
    </article>
  );
}
