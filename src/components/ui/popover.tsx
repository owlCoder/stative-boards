"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";

/**
 * A floating box under (or above) its anchor, in the browser's top layer so that
 * it is never clipped by a panel and works inside modal dialogs.
 */
export function Popover({ anchor, onClose, matchWidth, keepOnTab, className, children }: {
  anchor: RefObject<HTMLElement | null>;
  onClose: () => void;
  matchWidth?: boolean;
  /** For a box with several controls, where Tab moves between them. */
  keepOnTab?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useLayoutEffect(() => {
    const box = ref.current;
    if (!box || !anchor.current) return;
    box.showPopover();
    const place = () => {
      const at = anchor.current?.getBoundingClientRect();
      if (!at) return;
      if (matchWidth) box.style.minWidth = `${at.width}px`;
      const { offsetWidth: width, offsetHeight: height } = box;
      const below = at.bottom + 6;
      const top = below + height <= window.innerHeight - 8 ? below : Math.max(8, at.top - height - 6);
      box.style.top = `${top}px`;
      box.style.left = `${Math.max(8, Math.min(at.left, window.innerWidth - width - 8))}px`;
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [anchor, matchWidth]);

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!ref.current?.contains(target) && !anchor.current?.contains(target)) close.current();
    };
    // Wherever the focus is, Escape closes the popover and leaves a dialog around it open.
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      close.current();
      anchor.current?.focus();
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape, true);
    };
  }, [anchor]);

  return (
    <div
      ref={ref}
      popover="manual"
      onKeyDown={(event) => {
        if (event.key === "Tab" && !keepOnTab) close.current();
      }}
      className={`fixed inset-auto m-0 rounded-xl border border-line bg-raise p-1 text-ink shadow-pop ${className ?? ""}`}
    >
      {children}
    </div>
  );
}
