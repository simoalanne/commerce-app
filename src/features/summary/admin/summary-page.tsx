import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";

import { adminApi } from "@/lib/admin-api.ts";

import { RevenueChart } from "./revenue-chart.tsx";
import { SummaryCards } from "./summary-cards.tsx";

const route = getRouteApi("/admin/_app/");

export function SummaryPage() {
  const { days = 30 } = route.useSearch();
  const navigate = route.useNavigate();
  const { data: summary } = useSuspenseQuery(
    adminApi.summary.get.queryOptions({
      request: { query: { days } },
      select: (response) => response.body,
    }),
  );

  return (
    <div className="flex flex-col gap-4 px-4 lg:gap-6 lg:px-6">
      <SummaryCards kpis={summary.kpis} windowDays={summary.windowDays} />
      <RevenueChart
        revenueByDay={summary.chart.revenueByDay}
        windowDays={summary.windowDays}
        onWindowDaysChange={(nextDays) => void navigate({ search: { days: nextDays } })}
      />
    </div>
  );
}
