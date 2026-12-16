import { useTranslations } from "use-intl";
import * as z from "zod";

import { Alert, AlertAction, AlertDescription } from "@/components/shadcn/alert";
import { Button } from "@/components/shadcn/button";

// Before streaming starts, the API's JSON error is the message. Afterwards it
// is the text the route's onError returns.
const ApiError = z
  .string()
  .transform((text, context) => {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      context.addIssue("Not JSON");
      return z.NEVER;
    }
  })
  .pipe(z.object({ code: z.string() }));

export function AssistantError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const t = useTranslations("assistant");
  const code = ApiError.safeParse(error.message).data?.code;
  const message = {
    RATE_LIMIT_EXCEEDED: t("errors.rateLimit"),
    ASSISTANT_USAGE_LIMIT_REACHED: t("errors.usageLimit"),
    REQUEST_VALIDATION_FAILED: t("errors.tooLong"),
  }[code ?? ""];
  const canRetry = code !== "ASSISTANT_USAGE_LIMIT_REACHED" && code !== "REQUEST_VALIDATION_FAILED";

  return (
    <Alert variant="destructive">
      <AlertDescription>{message ?? t("errors.unexpected")}</AlertDescription>
      {canRetry ? (
        <AlertAction>
          <Button variant="outline" size="xs" onClick={onRetry}>
            {t("retry")}
          </Button>
        </AlertAction>
      ) : null}
    </Alert>
  );
}
