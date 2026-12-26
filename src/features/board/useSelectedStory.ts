"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import type { StoryDto } from "@/domain/types";

/** The story open in the side panel; `?task=<id>` opens one from a link. */
export function useSelectedStory(stories: StoryDto[]) {
  const [selectedId, setSelectedId] = useState(useSearchParams().get("task"));
  return {
    selected: stories.find((story) => story.id === selectedId) ?? null,
    open: (id: string) => setSelectedId(id),
    close: () => setSelectedId(null),
  };
}
