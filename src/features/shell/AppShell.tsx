"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Avatar, StateGlyph } from "@/components/ui/display";
import { Icon, type IconName } from "@/components/ui/icons";
import { Brand } from "@/components/ui/logo";
import type { ProjectDto } from "@/domain/types";
import { fmt } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";
import { logoutAction } from "@/lib/actions/auth.actions";
import { SearchPalette } from "./SearchPalette";
import { useUnread } from "./use-unread";

const progress = (project: ProjectDto) =>
  project.storyCount ? (project.doneCount ?? 0) / project.storyCount : 0;

function SideLink({ href, active, icon, badge, children }: { href: string; active: boolean; icon: ReactNode; badge?: ReactNode; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex h-9 items-center gap-2.5 rounded-[9px] px-2.5 text-[13.5px] ${active ? "bg-surf font-semibold shadow-card" : "hover:bg-sunk"}`}
    >
      {icon}
      <span className="truncate">{children}</span>
      {badge}
    </Link>
  );
}

export function AppShell({ userName, projects, unreadCount, children }: {
  userName: string;
  unreadCount: number;
  projects: ProjectDto[];
  children: ReactNode;
}) {
  const { dict } = useI18n();
  const t = dict.nav;
  const pathname = usePathname();
  const [searching, setSearching] = useState(false);
  const unread = useUnread(unreadCount, pathname);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearching((shown) => !shown);
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const isHome = pathname === "/" || pathname.startsWith("/projects/");
  const main: { href: string; label: string; icon: IconName; active: boolean }[] = [
    { href: "/", label: t.projects, icon: "folder", active: pathname === "/" },
    { href: "/my-work", label: t.myWork, icon: "check", active: pathname === "/my-work" },
    { href: "/notifications", label: t.notifications, icon: "bell", active: pathname === "/notifications" },
    { href: "/trash", label: t.trash, icon: "trash", active: pathname === "/trash" },
  ];
  const phone = [
    { ...main[0], active: isHome },
    main[1],
    main[2],
    { href: "/account", label: t.account, icon: "user" as const, active: pathname === "/account" || pathname === "/about" },
  ];

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col gap-5 px-3 py-4 md:flex">
        <Link href="/" className="px-2">
          <Brand />
        </Link>
        <button
          type="button"
          onClick={() => setSearching(true)}
          className="flex h-10 shrink-0 items-center gap-2.5 rounded-[10px] border border-line bg-surf px-2.5 text-[13.5px] text-mute hover:border-mute"
        >
          <Icon name="search" />
          <span className="flex-1 text-left">{dict.search.button}</span>
          <kbd className="rounded-md border border-line bg-sunk px-1.5 font-mono text-[11px]">Ctrl K</kbd>
        </button>

        <nav aria-label={t.main} className="flex flex-col gap-0.5">
          {main.map((item) => (
            <SideLink
              key={item.href}
              href={item.href}
              active={item.active}
              icon={<Icon name={item.icon} className="text-mute" />}
              badge={item.icon === "bell" && unread > 0 && (
                <span className="ml-auto min-w-5 rounded-full bg-lime px-1.5 text-center text-[11px] leading-5 font-bold text-[#101112]">
                  <span aria-hidden="true">{unread > 99 ? "99+" : unread}</span>
                  <span className="sr-only">{fmt(dict.notifications.unread, { count: unread })}</span>
                </span>
              )}
            >
              {item.label}
            </SideLink>
          ))}
        </nav>
        <nav aria-label={t.projects} className="flex min-h-0 flex-col gap-0.5 overflow-y-auto">
          <p className="px-2.5 pb-1.5 text-[11.5px] font-semibold text-mute">{t.projects}</p>
          {projects.map((project) => (
            <SideLink
              key={project.id}
              href={`/projects/${project.id}/board`}
              active={pathname.startsWith(`/projects/${project.id}/`)}
              icon={<StateGlyph fraction={progress(project)} />}
            >
              {project.name}
            </SideLink>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-0.5">
          <SideLink href="/about" active={pathname === "/about"} icon={<Icon name="info" className="text-mute" />}>
            {t.about}
          </SideLink>
          <div className="mt-2 flex items-center gap-2">
            <Link href="/account" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[9px] px-2 py-1 hover:bg-sunk">
              <Avatar name={userName} size={30} />
              <span className="truncate text-[13px] font-medium">{userName}</span>
            </Link>
            <form action={logoutAction}>
              <button
                aria-label={t.logout}
                title={t.logout}
                className="flex size-8 items-center justify-center rounded-lg text-mute hover:bg-sunk hover:text-ink"
              >
                <Icon name="logout" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col pb-24 md:my-2.5 md:mr-2.5 md:rounded-[18px] md:border md:border-line md:bg-main md:pb-6">
        {children}
      </main>

      <SearchPalette open={searching} onClose={() => setSearching(false)} projects={projects} />

      <nav aria-label={t.main} className="fixed inset-x-3 bottom-3 z-30 flex h-[62px] items-center justify-around rounded-[20px] bg-ink md:hidden">
        {phone.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            aria-current={item.active ? "page" : undefined}
            className={`relative flex h-11 w-14 items-center justify-center rounded-[14px] ${item.active ? "bg-lime text-[#101112]" : "text-app"}`}
          >
            <Icon name={item.icon} size={21} />
            {item.icon === "bell" && unread > 0 && <span className="absolute top-2 right-3.5 size-2.5 rounded-full bg-lime ring-2 ring-ink" />}
          </Link>
        ))}
        <button type="button" aria-label={dict.search.button} onClick={() => setSearching(true)} className="flex h-11 w-14 items-center justify-center rounded-[14px] text-app">
          <Icon name="search" size={21} />
        </button>
      </nav>
    </div>
  );
}
