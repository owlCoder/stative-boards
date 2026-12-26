import { fmt, type Locale, DEFAULT_LOCALE } from "@/i18n/config";
import { DICTIONARIES } from "@/i18n/dictionaries";
import { getLocale } from "@/i18n/server";
import { sendMail } from "@/lib/mail";

const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/**
 * Writes the reset link in the language of the person asking. The send is not
 * awaited, so the answer takes as long for an unknown address as for a known one.
 */
export async function sendPasswordResetMail(to: string, name: string, token: string): Promise<void> {
  // Outside a request (tests, scripts) there is no language cookie.
  const locale: Locale = await getLocale().catch(() => DEFAULT_LOCALE);
  const t = DICTIONARIES[locale].resetMail;
  // Always the configured address, never the Host header of the request.
  const base = (process.env.BETTER_AUTH_URL ?? "http://localhost:3004").replace(/\/+$/, "");
  const link = `${base}/reset?token=${encodeURIComponent(token)}`;
  const greeting = fmt(t.greeting, { name });

  void sendMail({
    to,
    subject: t.subject,
    text: `${greeting}\n\n${t.intro}\n${link}\n\n${t.expires}\n${t.ignore}\n\nStative Boards · Stative Software Solutions`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#101112">
<p style="font-size:18px;font-weight:700">Stative Boards</p>
<p>${escapeHtml(greeting)}</p>
<p>${escapeHtml(t.intro)}</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#c6ff3d;color:#101112;font-weight:700;text-decoration:none;padding:12px 20px;border-radius:10px">${escapeHtml(t.button)}</a></p>
<p style="font-size:13px;color:#5a5d56">${escapeHtml(t.expires)}<br>${escapeHtml(t.ignore)}</p>
<p style="font-size:12px;color:#5a5d56">Stative Software Solutions · <a href="https://stative.nl" style="color:#5a5d56">stative.nl</a></p>
</div>`,
  }).catch((error) => console.error("Password reset email was not sent", error));
}
