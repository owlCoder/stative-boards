import type { ReactNode } from "react";
import { Brand } from "@/components/ui/logo";
import { Icon } from "@/components/ui/icons";
import { BoardArt } from "./BoardArt";
import type { Dict } from "@/i18n/dictionaries";
import { LanguagePicker } from "@/features/shell/LanguagePicker";

const SOURCE_URL = "https://github.com/owlCoder/stative-boards";

export function AuthScreen({ dict, children }: { dict: Dict; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <section className="m-2.5 hidden flex-1 flex-col items-center justify-center gap-10 rounded-3xl bg-lime p-12 text-[#101112] lg:flex">
        <BoardArt className="w-full max-w-[640px]" />
        <p className="max-w-[640px] text-center text-4xl leading-tight font-semibold tracking-tighter xl:text-5xl">
          {dict.auth.headline}
        </p>
      </section>
      <main className="flex w-full flex-col justify-between gap-8 px-6 py-8 sm:px-16 lg:w-[560px] lg:shrink-0">
        <div className="flex items-center justify-between gap-3">
          <Brand size={36} />
          <LanguagePicker />
        </div>
        <div className="mx-auto w-full max-w-sm">{children}</div>
        <footer className="text-xs leading-relaxed text-mute">
          © {new Date().getFullYear()} Stative Software Solutions
          <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            <a href="https://stative.nl" className="flex items-center gap-1.5 text-ink hover:underline">
              <Icon name="globe" size={13} />
              stative.nl
            </a>
            <a href={SOURCE_URL} className="flex items-center gap-1.5 text-ink hover:underline">
              <Icon name="code" size={13} />
              {dict.auth.sourceCode}
            </a>
          </span>
        </footer>
      </main>
    </div>
  );
}
