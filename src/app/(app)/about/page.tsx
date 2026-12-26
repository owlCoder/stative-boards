import { ButtonLink, Card } from "@/components/ui/controls";
import { BoardsLogo } from "@/components/ui/logo";
import { StativeMark } from "@/components/ui/mark";
import { Page } from "@/features/shell/PageHeader";
import { fmt } from "@/i18n/config";
import { getDict } from "@/i18n/server";

const SOURCE_URL = "https://github.com/owlCoder/stative-boards";

export default async function AboutPage() {
  const t = (await getDict()).about;
  const rows = [
    [t.owner, t.ownerValue],
    [t.version, process.env.NEXT_PUBLIC_APP_VERSION ?? ""],
    [t.license, "GNU AGPL-3.0"],
  ];
  return (
    <Page title={t.title}>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="flex flex-col justify-between gap-8 rounded-2xl bg-lime p-7 text-[#101112]">
          <span className="flex items-center justify-between">
            <BoardsLogo size={72} />
            <StativeMark size={48} />
          </span>
          <div>
            <h2 className="text-3xl leading-tight font-semibold tracking-tight">{t.lead}</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed">{t.body}</p>
          </div>
        </section>
        <div className="flex flex-col gap-4">
          <Card>
            <dl className="divide-y divide-line">
              {rows.map(([label, value]) => (
                <div key={label} className="flex flex-wrap justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0">
                  <dt className="text-mute">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card>
            <p className="text-[13px] leading-relaxed text-mute">{t.licenseText}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <ButtonLink href="https://stative.nl" icon="globe">{t.visit}</ButtonLink>
              <ButtonLink href={SOURCE_URL} icon="code">{t.source}</ButtonLink>
            </div>
            <p className="mt-4 text-xs text-mute">{fmt(t.copyright, { year: new Date().getFullYear() })}</p>
          </Card>
        </div>
      </div>
    </Page>
  );
}
