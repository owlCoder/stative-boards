"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { Button, IconButton } from "./controls";

/** Native modal <dialog>: focus trap, Escape and inert background come with it. */
function Modal({ open, onClose, label, className, children }: {
  open: boolean;
  onClose: () => void;
  label: string;
  className: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  if (!open) return null;
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={className}
    >
      {children}
    </dialog>
  );
}

interface PanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Replaces the plain title in the header bar. */
  heading?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

function PanelBody({ title, heading, footer, onClose, children }: Omit<PanelProps, "open">) {
  const { dict } = useI18n();
  return (
    <div className="flex h-full max-h-[inherit] flex-col">
      <header className="flex items-center gap-3 border-b border-line px-5 py-3">
        {heading ?? <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>}
        <IconButton icon="x" label={dict.common.close} onClick={onClose} className="ml-auto" />
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
      {footer && <footer className="border-t border-line px-5 py-3">{footer}</footer>}
    </div>
  );
}

export function SidePanel({ open, wide, ...props }: PanelProps & { wide?: boolean }) {
  return (
    <Modal
      open={open}
      onClose={props.onClose}
      label={props.title}
      className={`fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-full border-line bg-surf p-0 sm:inset-y-2.5 sm:right-2.5 sm:h-[calc(100dvh-20px)] sm:rounded-2xl sm:border ${wide ? "sm:w-[760px]" : "sm:w-[460px]"}`}
    >
      <PanelBody {...props} />
    </Modal>
  );
}

export function Dialog({ open, ...props }: PanelProps) {
  return (
    <Modal
      open={open}
      onClose={props.onClose}
      label={props.title}
      className="m-auto max-h-[90dvh] w-[min(520px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-line bg-surf p-0"
    >
      <PanelBody {...props} />
    </Modal>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel, danger, loading, onConfirm, onCancel }: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { dict } = useI18n();
  return (
    <Dialog
      open={open}
      title={title}
      onClose={onCancel}
      footer={
        <div className="flex justify-end gap-2">
          <Button onClick={onCancel}>{dict.common.cancel}</Button>
          <Button variant={danger ? "danger" : "primary"} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="text-sm leading-relaxed text-mute">{message}</p>
    </Dialog>
  );
}

type ShowToast = (message: string, ok: boolean) => void;
const ToastContext = createContext<ShowToast>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string; ok: boolean } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const show = useCallback<ShowToast>((message, ok) => setToast({ id: Date.now(), message, ok }), []);

  useEffect(() => {
    // A manual popover lives in the top layer, so it stays visible above open dialogs.
    ref.current?.hidePopover();
    // Without a message there is nothing to show, not an empty box.
    if (!toast) return;
    ref.current?.showPopover();
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        ref={ref}
        popover="manual"
        role="status"
        className={`fixed inset-x-0 top-auto bottom-24 mx-auto md:bottom-5 w-fit max-w-[calc(100vw-24px)] rounded-xl border-0 px-4 py-2.5 text-sm font-medium shadow-card ${toast?.ok ? "bg-ink text-app" : "bg-orabg text-ora"}`}
      >
        {toast?.message}
      </div>
    </ToastContext.Provider>
  );
}
