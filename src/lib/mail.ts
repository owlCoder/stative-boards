import nodemailer, { type Transporter } from "nodemailer";

/** Email is optional: it is on once a server and a sender are set. */
export const mailEnabled = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);

let transport: Transporter | undefined;

function transporter(): Transporter {
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465;
  const user = process.env.SMTP_USER;
  return (transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    // A password never travels over an unencrypted connection.
    requireTLS: Boolean(user) && !secure,
    auth: user ? { user, pass: process.env.SMTP_PASSWORD ?? "" } : undefined,
  }));
}

export async function sendMail(message: { to: string; subject: string; text: string; html: string }): Promise<void> {
  await transporter().sendMail({ from: process.env.SMTP_FROM, ...message });
}
