import type { ReactNode } from "react";
import { Brand } from "@/components/ui/logo";
import { Icon, type IconName } from "@/components/ui/icons";
import type { Dict } from "@/i18n/dictionaries";
import { LanguagePicker } from "@/features/shell/LanguagePicker";
import { DemoBoard } from "./DemoBoard";
import { DotField } from "./DotField";

const SITE_URL = "https://stative.nl";
const SOURCE_URL = "https://github.com/owlCoder/stative-boards";

const FEATURES: { key: "board" | "sprints" | "testing"; icon: IconName }[] = [
  { key: "board", icon: "board" },
  { key: "sprints", icon: "sprint" },
  { key: "testing", icon: "bug" },
];

const FOOTER_LINK = "flex h-9 items-center gap-2 rounded-[10px] border border-line bg-surf px-3 text-[13px] font-medium hover:border-ink";

export function AuthScreen({ dict, children }: { dict: Dict; children: ReactNode }) {
  const t = dict.auth;
  return (
    <div className="flex min-h-dvh">
      <section className="relative m-2.5 hidden flex-1 overflow-hidden rounded-3xl bg-lime text-[#101112] lg:flex">
        <DotField />
        <div className="relative mx-auto flex w-full max-w-[700px] flex-col justify-center gap-8 p-8 xl:p-12">
          <div>
            <p className="text-4xl leading-[1.08] font-bold tracking-tighter text-balance xl:text-5xl">{t.headline}</p>
            <p className="mt-4 max-w-[46ch] text-base leading-relaxed font-medium xl:text-lg">{t.lead}</p>
          </div>
          <div>
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Icon name="info" />
              {t.demo.hint}
            </p>
            <DemoBoard />
          </div>
          <ul className="flex flex-wrap gap-2">
            {FEATURES.map(({ key, icon }) => (
              <li key={key} className="flex h-10 items-center gap-2 rounded-full bg-[#101112] pr-4 pl-3 text-sm font-semibold text-white">
                <Icon name={icon} size={18} className="text-[#c6ff3d]" />
                {t.features[key]}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <main className="flex w-full flex-col justify-between gap-8 px-6 py-7 sm:px-14 lg:w-[500px] lg:shrink-0 xl:w-[560px]">
        <div className="flex items-center justify-between gap-3">
          <Brand size={40} />
          <LanguagePicker />
        </div>
        <div className="mx-auto w-full max-w-sm">{children}</div>
        <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line pt-5">
          <p className="text-[13px] leading-snug">
            <span className="block font-semibold">© {new Date().getFullYear()} Stative Software Solutions</span>
            <span className="block text-mute">{t.openSource}</span>
          </p>
          <span className="flex gap-2">
            <a href={SITE_URL} className={FOOTER_LINK}>
              <Icon name="globe" size={16} />
              stative.nl
            </a>
            <a href={SOURCE_URL} className={FOOTER_LINK}>
              <Icon name="code" size={16} />
              {t.sourceCode}
            </a>
          </span>
        </footer>
      </main>
    </div>
  );
}
