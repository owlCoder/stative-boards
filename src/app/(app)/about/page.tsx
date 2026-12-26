import { AboutView } from "@/features/about/AboutView";
import { Page } from "@/features/shell/PageHeader";
import { getDict } from "@/i18n/server";

export default async function AboutPage() {
  const dict = await getDict();
  return (
    <Page title={dict.about.title}>
      <AboutView dict={dict} />
    </Page>
  );
}
