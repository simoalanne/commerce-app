import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";

import { Badge } from "@/components/shadcn/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import { useSettings } from "@/features/settings/use-settings.ts";
import { formatMoney } from "@/lib/money.ts";

type Kpis = {
  totalRevenueCents: number;
  revenueDeltaPct: number;
  paidOrders: number;
  paidOrdersDeltaPct: number;
  activeProducts: number;
  customers: number;
};

const numberFormatter = new Intl.NumberFormat("en-US");

const formatDelta = (pct: number) => `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`;

function KpiCard({
  title,
  value,
  badge,
  badgeClassName,
  footerTitle,
  footerNote,
}: {
  title: string;
  value: string;
  badge: string;
  badgeClassName?: string;
  footerTitle: string;
  footerNote: string;
}) {
  return (
    <Card className="@container/card">
      <CardHeader>
        <CardDescription>{title}</CardDescription>
        <CardTitle className="text-2xl font-semibold tabular-nums @xs/card:text-3xl">
          {value}
        </CardTitle>
        <CardAction>
          <Badge variant="outline" className={badgeClassName}>
            {badge}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardFooter className="flex-col items-start gap-1.5 text-sm">
        <div className="line-clamp-1 font-medium">{footerTitle}</div>
        <div className="text-muted-foreground">{footerNote}</div>
      </CardFooter>
    </Card>
  );
}

const trendClassName = (pct: number) => (pct >= 0 ? "text-success" : "text-destructive");

function TrendBadge({ pct }: { pct: number }) {
  const Icon = pct >= 0 ? TrendingUpIcon : TrendingDownIcon;
  return (
    <>
      <Icon data-icon="inline-start" />
      {formatDelta(pct)}
    </>
  );
}

export function SummaryCards({ kpis, windowDays }: { kpis: Kpis; windowDays: number }) {
  const { currency } = useSettings();

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total revenue</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @xs/card:text-3xl">
            {formatMoney(kpis.totalRevenueCents, currency)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className={trendClassName(kpis.revenueDeltaPct)}>
              <TrendBadge pct={kpis.revenueDeltaPct} />
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Revenue vs previous period</div>
          <div className="text-muted-foreground">Last {windowDays} days</div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Paid orders</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @xs/card:text-3xl">
            {numberFormatter.format(kpis.paidOrders)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className={trendClassName(kpis.paidOrdersDeltaPct)}>
              <TrendBadge pct={kpis.paidOrdersDeltaPct} />
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Paid orders vs previous period</div>
          <div className="text-muted-foreground">Last {windowDays} days</div>
        </CardFooter>
      </Card>

      <KpiCard
        title="Active products"
        value={numberFormatter.format(kpis.activeProducts)}
        badge="Inventory"
        footerTitle="Products currently available"
        footerNote="Visible in the store"
      />

      <KpiCard
        title="Customers"
        value={numberFormatter.format(kpis.customers)}
        badge="Total"
        footerTitle="Registered customer base"
        footerNote="All customer accounts"
      />
    </div>
  );
}
