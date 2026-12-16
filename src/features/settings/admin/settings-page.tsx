import { useSuspenseQuery } from "@tanstack/react-query";

import { adminSettingsQuery } from "./settings-query.ts";
import { StoreSettingsForm } from "./store-settings-form.tsx";

export function SettingsPage() {
  const { data: settings } = useSuspenseQuery(adminSettingsQuery());

  return (
    <div className="flex max-w-3xl flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          The store's identity, company details, prices and order timings.
        </p>
      </div>
      <StoreSettingsForm settings={settings} />
    </div>
  );
}
