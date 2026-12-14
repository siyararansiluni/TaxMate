import nodemailer from "nodemailer";

export async function sendPasswordResetEmail(
  email: string,
  token: string
): Promise<void> {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT);
  const secure = process.env.SMTP_SECURE === "true";
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM;
  const appBaseUrl = process.env.APP_BASE_URL;

  if (
    !host ||
    !Number.isInteger(port) ||
    !user ||
    !pass ||
    !from ||
    !appBaseUrl
  ) {
    throw new Error("SMTP password-reset configuration is incomplete");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  const resetUrl = new URL("/login", appBaseUrl);
  resetUrl.hash = `reset=${encodeURIComponent(token)}`;

  await transporter.sendMail({
    from,
    to: email,
    subject: "Reset your TaxMate password",
    text: `Reset your TaxMate password:\n\n${resetUrl}\n\nThis link expires in 15 minutes.`,
    html: `
      <p>Reset your TaxMate password:</p>
      <p><a href="${resetUrl.toString()}">Reset password</a></p>
      <p>This link expires in 15 minutes.</p>
    `,
  });
}