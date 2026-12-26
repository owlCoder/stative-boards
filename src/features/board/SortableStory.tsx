"use client";

import type { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

/** A story that opens on click or Enter and can be dragged. */
export function SortableStory({ id, disabled, label, onOpen, children }: {
  id: string;
  disabled: boolean;
  label: string;
  onOpen: () => void;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      aria-disabled={undefined}
      aria-label={label}
      onClick={onOpen}
      onKeyDown={(event) => {
        // Enter opens; Space picks the card up for keyboard dragging.
        if (event.key === "Enter" && !isDragging) onOpen();
        else listeners?.onKeyDown?.(event);
      }}
      className={`cursor-pointer rounded-xl ${isDragging ? "opacity-40" : ""}`}
    >
      {children}
    </div>
  );
}
