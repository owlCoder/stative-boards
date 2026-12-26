"use client";

import Link from "next/link";
import { useState, type ButtonHTMLAttributes, type ComponentProps, type DragEvent, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { Icon, type IconName } from "./icons";

const cx = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");

const VARIANTS = {
  primary: "bg-lime border-lime text-[#101112] font-semibold enabled:hover:brightness-95",
  secondary: "bg-surf border-line text-ink font-medium hover:bg-sunk",
  ghost: "border-transparent bg-transparent text-mute font-medium hover:bg-sunk hover:text-ink",
  danger: "bg-surf border-line text-ora font-semibold hover:bg-orabg",
};
const SIZES = { sm: "h-8 px-3 text-[13px]", md: "h-9 px-3.5 text-[13px]", lg: "h-12 px-5 text-[15px]" };

interface Look {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  icon?: IconName;
}

const iconSize = (size: Look["size"]) => (size === "sm" ? 16 : size === "lg" ? 20 : 17);

const look = ({ variant = "secondary", size = "md" }: Look, className?: string) =>
  cx(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border disabled:cursor-default disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
    className,
  );

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, Look {
  loading?: boolean;
}

export function Button({ variant, size, icon, loading, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button type="button" {...rest} disabled={disabled || loading} aria-busy={loading || undefined} className={look({ variant, size }, className)}>
      {loading ? <Spinner size={15} /> : icon ? <Icon name={icon} size={iconSize(size)} /> : null}
      {children}
    </button>
  );
}

/** A link that looks like a button. */
export function ButtonLink({ variant, size, icon, className, children, ...rest }: ComponentProps<typeof Link> & Look) {
  return (
    <Link {...rest} className={look({ variant, size }, className)}>
      {icon && <Icon name={icon} size={iconSize(size)} />}
      {children}
    </Link>
  );
}

export function IconButton({ icon, label, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string }) {
  return (
    <button
      type="button"
      {...rest}
      aria-label={label}
      data-tip={label}
      className={cx("inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-mute hover:bg-sunk hover:text-ink disabled:opacity-40", className)}
    >
      <Icon name={icon} />
    </button>
  );
}

const field = "rounded-[10px] border border-line bg-surf text-sm text-ink placeholder:text-mute/70 enabled:hover:border-mute focus:border-focus disabled:opacity-60";

export function Input({ className, icon, suffix, ...rest }: InputHTMLAttributes<HTMLInputElement> & { icon?: IconName; suffix?: string }) {
  if (!icon && !suffix) return <input {...rest} className={cx(field, "h-10 w-full min-w-0 px-3", className)} />;
  return (
    <span className={cx("relative flex min-w-0", className)}>
      {icon && <Icon name={icon} size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-mute" />}
      <input {...rest} className={cx(field, "h-10 w-full min-w-0", icon ? "pl-9" : "pl-3", suffix ? "pr-8" : "pr-3")} />
      {suffix && <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-mute">{suffix}</span>}
    </span>
  );
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...rest} className={cx(field, "w-full min-w-0 px-3 py-2.5 leading-relaxed", className)} />;
}

/** Replaces the system file field: click or drop. */
export function FileDrop({ label, accept, onFile }: { label: string; accept: string; onFile: (file: File | undefined) => void }) {
  const { dict } = useI18n();
  const [name, setName] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const take = (file: File | undefined) => {
    setName(file?.name ?? null);
    onFile(file);
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    take(event.dataTransfer.files[0]);
  };
  return (
    <label
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={cx(
        "flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center focus-within:border-ink hover:border-mute hover:bg-sunk/50",
        over ? "border-ink bg-sunk" : "border-line",
      )}
    >
      <Icon name={name ? "file" : "upload"} size={22} className="text-mute" />
      <span className="text-sm font-medium">{name ?? dict.common.chooseFile}</span>
      <span className="text-xs text-mute">{dict.common.dropFile}</span>
      <input type="file" aria-label={label} accept={accept} onChange={(event) => take(event.target.files?.[0])} className="sr-only" />
    </label>
  );
}

/**
 * A labelled control. Native fields are wrapped by the label, so no ids are
 * needed; `group` is for our own controls, which name themselves.
 */
export function Field({ label, hint, className, group, children }: { label: string; hint?: string; className?: string; group?: boolean; children: ReactNode }) {
  const Tag = group ? "div" : "label";
  return (
    <Tag className={cx("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="text-[13px] font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-mute">{hint}</span>}
    </Tag>
  );
}

export function FormError({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="flex items-center gap-2 rounded-[10px] bg-orabg px-3 py-2 text-[13px] text-ora">
      <Icon name="alert" size={15} />
      {message}
    </p>
  ) : null;
}

export function Spinner({ size = 18 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block animate-spin rounded-full border-2 border-current border-r-transparent"
      style={{ width: size, height: size }}
    />
  );
}

export function EmptyState({ icon, title, message, children }: { icon?: IconName; title: string; message?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line bg-surf/40 px-6 py-12 text-center">
      {icon && (
        <span className="mb-1 flex size-12 items-center justify-center rounded-2xl bg-sunk text-mute">
          <Icon name={icon} size={22} />
        </span>
      )}
      <p className="text-[15px] font-semibold">{title}</p>
      {message && <p className="max-w-md text-sm text-mute">{message}</p>}
      {children && <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

export function Card({ icon, title, description, actions, children, className }: {
  icon?: IconName;
  title?: string;
  description?: string;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx("min-w-0 rounded-2xl border border-line bg-surf p-5", className)}>
      {(title || actions) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 gap-3">
            {icon && (
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sunk">
                <Icon name={icon} size={17} />
              </span>
            )}
            <div className="min-w-0">
              {title && <h2 className={cx("text-[15px] font-semibold tracking-tight", !description && icon && "leading-9")}>{title}</h2>}
              {description && <p className="mt-0.5 text-[13px] text-mute">{description}</p>}
            </div>
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange, className }: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode; icon?: IconName; name?: string }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cx("flex gap-0.5 rounded-xl bg-sunk p-1", className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-label={option.name}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cx(
            "flex h-8 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[13px] font-medium",
            option.value === value ? "bg-raise text-ink shadow-card" : "text-mute hover:text-ink",
          )}
        >
          {option.icon && <Icon name={option.icon} size={16} />}
          {option.label}
        </button>
      ))}
    </div>
  );
}
