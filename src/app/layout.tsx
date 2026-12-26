import type { Metadata, Viewport } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./globals.css";
import { BubbleLayer } from "@/components/ui/layer";
import { ToastProvider } from "@/components/ui/overlay";
import { HTML_LANGS } from "@/i18n/config";
import { I18nProvider } from "@/i18n/I18nProvider";
import { getDict, getLocale } from "@/i18n/server";
import { themeInitScript } from "@/lib/preferences";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDict();
  return {
    title: { default: "Stative Boards", template: "%s · Stative Boards" },
    description: dict.meta.description,
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, dict] = await Promise.all([getLocale(), getDict()]);
  return (
    <html lang={HTML_LANGS[locale]} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <I18nProvider locale={locale} dict={dict}>
          <ToastProvider>{children}</ToastProvider>
          <BubbleLayer />
        </I18nProvider>
      </body>
    </html>
  );
}
