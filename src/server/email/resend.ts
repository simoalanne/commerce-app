import { Resend } from "resend";

import type { EmailSender, SendEmailInput } from "./email.ts";

const formatRecipient = ({ email, name }: SendEmailInput["to"]) =>
  name?.trim() ? `${name.trim()} <${email}>` : email;

// Resend allows only these characters in tags.
const normalizeTagPart = (value: string) =>
  value.replace(/[^A-Za-z0-9_-]+/g, "-").replace(/-+/g, "-");

export const createResendEmailSender = ({
  apiKey,
  fromEmail,
}: {
  apiKey: string;
  fromEmail: string;
}): EmailSender => {
  const resend = new Resend(apiKey);

  return {
    sendEmail: async (input) => {
      const response = await resend.emails.send(
        {
          from: `${input.fromName} <${fromEmail}>`,
          to: formatRecipient(input.to),
          subject: input.subject,
          html: input.html,
          text: input.text,
          replyTo: input.replyTo,
          tags: input.tags?.map((tag) => ({
            name: normalizeTagPart(tag.name),
            value: normalizeTagPart(tag.value),
          })),
          attachments: input.attachments,
        },
        { idempotencyKey: input.idempotencyKey },
      );

      if (response.error) throw response.error;
    },
  };
};
