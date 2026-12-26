import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/controls";
import { Icon, type IconName } from "@/components/ui/icons";
import { BoardsLogo } from "@/components/ui/logo";
import { StativeMark } from "@/components/ui/mark";
import type { Dict } from "@/i18n/dictionaries";
import { fmt } from "@/i18n/config";
import pkg from "../../../package.json";

const SOURCE_URL = "https://github.com/owlCoder/stative-boards";
const SITE_URL = "https://stative.nl";
const CONTACT = "support@stative.nl";

const FEATURE_ICONS: IconName[] = ["board", "list", "sprint", "check", "bug", "eye", "download", "languages"];
const SECURITY_ICONS: IconName[] = ["server", "shield", "key", "lock"];
const SHORTCUTS = [["Ctrl", "K"], ["Enter"], ["Space"], ["↑", "↓", "←", "→"], ["Esc"]];

/** Who may do what, in the order of `about.permissions`: the lowest role that can. */
const LOWEST_ROLE = [0, 0, 1, 1, 2, 2, 2];
const ROLES = ["viewer", "member", "admin"] as const;

/** The release line in use: the major number, or "0.x" before a first release. */
const version = (name: keyof typeof pkg.dependencies | keyof typeof pkg.devDependencies) => {
  const [major, minor] = ({ ...pkg.dependencies, ...pkg.devDependencies })[name].replace(/^\^/, "").split(".");
  return major === "0" ? `0.${minor}` : major;
};

const STACK = [
  { name: "Next.js", version: version("next"), license: "MIT", url: "https://nextjs.org" },
  { name: "React", version: version("react"), license: "MIT", url: "https://react.dev" },
  { name: "TypeScript", version: version("typescript"), license: "Apache-2.0", url: "https://www.typescriptlang.org" },
  { name: "PostgreSQL", version: "17", license: "PostgreSQL", url: "https://www.postgresql.org" },
  { name: "Drizzle ORM", version: version("drizzle-orm"), license: "Apache-2.0", url: "https://orm.drizzle.team" },
  { name: "Better Auth", version: version("better-auth"), license: "MIT", url: "https://www.better-auth.com" },
  { name: "Tailwind CSS", version: version("tailwindcss"), license: "MIT", url: "https://tailwindcss.com" },
  { name: "dnd kit", version: version("@dnd-kit/core"), license: "MIT", url: "https://dndkit.com" },
  { name: "ALTCHA", version: version("altcha-lib"), license: "MIT", url: "https://altcha.org" },
  { name: "Zod", version: version("zod"), license: "MIT", url: "https://zod.dev" },
  { name: "Lucide", version: version("lucide-react"), license: "ISC", url: "https://lucide.dev" },
  { name: "Geist", version: version("@fontsource-variable/geist"), license: "OFL-1.1", url: "https://vercel.com/font" },
];

function Section({ icon, title, lead, className, children }: {
  icon: IconName;
  title: string;
  lead?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`rounded-2xl border border-line bg-surf p-5 shadow-card sm:p-6 ${className ?? ""}`}>
      <header className="mb-5 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime text-[#101112]">
          <Icon name={icon} size={21} />
        </span>
        <div>
          <h2 className="text-lg leading-6 font-semibold tracking-tight">{title}</h2>
          {lead && <p className="text-[13px] text-mute">{lead}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

export function AboutView({ dict }: { dict: Dict }) {
  const t = dict.about;
  const chips: { icon: IconName; label: string }[] = [
    { icon: "package", label: fmt(t.chips.version, { version: pkg.version }) },
    { icon: "scale", label: "GNU AGPL-3.0" },
    { icon: "server", label: t.chips.selfHosted },
    { icon: "shield", label: t.chips.noTracking },
  ];
  const facts = [
    [t.owner, t.ownerValue],
    [t.version, pkg.version],
    [t.license, "GNU AGPL-3.0"],
  ];

  return (
    <div className="flex flex-col gap-4">
      <section className="relative overflow-hidden rounded-3xl bg-lime p-6 text-[#101112] sm:p-10">
        <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-10 opacity-10">
          <StativeMark size={320} />
        </div>
        <div className="relative flex max-w-3xl flex-col gap-5">
          <span className="flex items-center gap-4">
            <BoardsLogo size={76} />
            <span className="text-2xl font-bold tracking-tight">Stative Boards</span>
          </span>
          <h2 className="text-3xl leading-[1.1] font-bold tracking-tighter text-balance sm:text-[42px]">{t.lead}</h2>
          <p className="max-w-2xl text-[15px] leading-relaxed font-medium">{t.body}</p>
          <ul className="flex flex-wrap gap-2">
            {chips.map((chip) => (
              <li key={chip.label} className="flex h-9 items-center gap-2 rounded-full bg-[#101112] pr-4 pl-3 text-[13px] font-semibold text-white">
                <Icon name={chip.icon} size={16} className="text-[#c6ff3d]" />
                {chip.label}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={SOURCE_URL} icon="code">{t.links.source}</ButtonLink>
            <ButtonLink href={`${SOURCE_URL}#readme`} icon="file">{t.links.docs}</ButtonLink>
            <ButtonLink href={`${SOURCE_URL}/issues`} icon="bug">{t.links.issue}</ButtonLink>
            <ButtonLink href={SITE_URL} icon="globe">{t.links.site}</ButtonLink>
          </div>
        </div>
      </section>

      <Section icon="grid" title={t.featuresTitle}>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {t.features.map((feature, index) => (
            <li key={feature.title} className="rounded-xl bg-sunk/60 p-4">
              <span className="mb-3 grid size-9 place-items-center rounded-lg bg-surf">
                <Icon name={FEATURE_ICONS[index]} size={19} />
              </span>
              <h3 className="text-sm font-semibold">{feature.title}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-mute">{feature.text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <div className="grid gap-4 xl:grid-cols-2">
        <Section icon="rocket" title={t.stepsTitle}>
          <ol className="flex flex-col gap-4">
            {t.steps.map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-[13px] font-bold text-app">{index + 1}</span>
                <span>
                  <span className="block text-sm font-semibold">{step.title}</span>
                  <span className="block text-[13px] leading-relaxed text-mute">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </Section>

        <Section icon="users" title={t.rolesTitle} lead={t.rolesLead}>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-line text-left">
                  <th scope="col" className="py-2 pr-3 font-semibold">{t.permission}</th>
                  {ROLES.map((role) => (
                    <th key={role} scope="col" className="px-1.5 py-2 text-center font-semibold">{dict.roles[role]}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {t.permissions.map((permission, index) => (
                  <tr key={permission}>
                    <th scope="row" className="py-2.5 pr-3 text-left font-normal">{permission}</th>
                    {ROLES.map((role, rank) => {
                      const allowed = rank >= LOWEST_ROLE[index];
                      return (
                        <td key={role} className="px-1.5 py-2.5 text-center">
                          <span className={`inline-grid size-6 place-items-center rounded-md ${allowed ? "bg-lime text-[#101112]" : "text-mute"}`}>
                            <Icon name={allowed ? "check" : "minus"} size={15} />
                          </span>
                          <span className="sr-only">{allowed ? t.allowed : t.denied}</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section icon="shield" title={t.securityTitle}>
          <ul className="grid gap-4 sm:grid-cols-2">
            {t.security.map((item, index) => (
              <li key={item.title}>
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Icon name={SECURITY_ICONS[index]} size={17} />
                  {item.title}
                </span>
                <p className="mt-1 text-[13px] leading-relaxed text-mute">{item.text}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section icon="keyboard" title={t.shortcutsTitle}>
          <dl className="divide-y divide-line">
            {t.shortcuts.map((shortcut, index) => (
              <div key={shortcut} className="flex items-center justify-between gap-3 py-2.5 text-[13px] first:pt-0 last:pb-0">
                <dt>{shortcut}</dt>
                <dd className="flex gap-1">
                  {SHORTCUTS[index].map((key) => (
                    <kbd key={key} className="grid h-7 min-w-7 place-items-center rounded-lg border border-b-[3px] border-line bg-sunk px-2 font-mono text-xs font-semibold">
                      {key}
                    </kbd>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section icon="package" title={t.techTitle} lead={t.techLead} className="xl:col-span-2">
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {STACK.map((item) => (
              <li key={item.name}>
                <a href={item.url} className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2.5 hover:border-ink">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{item.name}</span>
                    <span className="block font-mono text-[11.5px] text-mute">{item.version}</span>
                  </span>
                  <span className="rounded-md bg-sunk px-1.5 py-0.5 text-[11px] font-semibold">{item.license}</span>
                </a>
              </li>
            ))}
          </ul>
        </Section>

        <Section icon="code" title={t.openTitle} lead={t.openText}>
          <ul className="flex flex-col gap-2">
            {t.openRights.map((right) => (
              <li key={right} className="flex items-start gap-2 text-sm">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-lime text-[#101112]">
                  <Icon name="check" size={13} />
                </span>
                {right}
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-sunk/70 p-3 text-[13px] leading-relaxed">
            <Icon name="info" size={17} className="mt-0.5" />
            {t.openDuty}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <ButtonLink href={`${SOURCE_URL}/blob/main/LICENSE`} icon="scale">GNU AGPL-3.0</ButtonLink>
            <ButtonLink href={`${SOURCE_URL}/blob/main/SECURITY.md`} icon="shield">{t.links.security}</ButtonLink>
          </div>
        </Section>

        <Section icon="info" title="Stative Software Solutions">
          <dl className="divide-y divide-line">
            {facts.map(([label, value]) => (
              <div key={label} className="flex flex-wrap justify-between gap-2 py-2.5 text-sm first:pt-0">
                <dt className="text-mute">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
            <div className="flex flex-wrap justify-between gap-2 py-2.5 text-sm">
              <dt className="text-mute">{t.contact}</dt>
              <dd className="font-medium"><a className="underline" href={`mailto:${CONTACT}`}>{CONTACT}</a></dd>
            </div>
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-mute">{t.trademarks}</p>
          <p className="mt-3 text-xs font-semibold">{fmt(t.copyright, { year: new Date().getFullYear() })}</p>
        </Section>
      </div>
    </div>
  );
}
