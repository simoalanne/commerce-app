import type { Env } from "@/server/env.ts";

import { createResendEmailSender } from "./resend.ts";

export type SendEmailInput = {
  to: { email: string; name?: string | null };
  /** The sender's display name, normally the store's. */
  fromName: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  idempotencyKey?: string;
  tags?: { name: string; value: string }[];
  attachments?: { filename: string; content: Buffer | string }[];
};

export type EmailSender = {
  sendEmail: (input: SendEmailInput) => Promise<void>;
};

// Prints the email, so flows like order confirmation can be followed without
// an email account.
const consoleEmailSender: EmailSender = {
  sendEmail: async (input) => {
    const attachments = input.attachments?.map((attachment) => attachment.filename).join(", ");
    console.info(
      [
        "",
        "──── email (printed, not sent) ────",
        `To:      ${input.to.name ? `${input.to.name} <${input.to.email}>` : input.to.email}`,
        `Subject: ${input.subject}`,
        ...(attachments ? [`Attachments: ${attachments}`] : []),
        "",
        input.text,
        "───────────────────────────────────",
      ].join("\n"),
    );
  },
};

// Visitors of a public demo type addresses we have no reason to write to.
const discardingEmailSender: EmailSender = { sendEmail: async () => {} };

export const createEmailSender = (env: Env): EmailSender => {
  if (env.DEMO_MODE) return discardingEmailSender;
  if (env.EMAIL_PROVIDER === "resend" && env.RESEND_API_KEY && env.RESEND_FROM_EMAIL) {
    return createResendEmailSender({
      apiKey: env.RESEND_API_KEY,
      fromEmail: env.RESEND_FROM_EMAIL,
    });
  }
  return consoleEmailSender;
};
