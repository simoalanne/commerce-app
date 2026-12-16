import { adminApi } from "@/lib/admin-api.ts";

import { SettingsFormSchema } from "../settings-form.ts";

export const adminSettingsQuery = () =>
  adminApi.settings.get.queryOptions({
    // The form takes only what the schema knows; the row's other columns are dropped.
    select: (response) => SettingsFormSchema.parse(response.body),
  });
