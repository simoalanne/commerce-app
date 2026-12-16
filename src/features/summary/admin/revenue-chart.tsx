import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/shadcn/chart";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shadcn/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/shadcn/toggle-group";
import { useSettings } from "@/features/settings/use-settings.ts";

type Range = 7 | 30 | 90;

const ranges: { days: Range; label: string }[] = [
  { days: 90, label: "Last 3 months" },
  { days: 30, label: "Last 30 days" },
  { days: 7, label: "Last 7 days" },
];

const rangeItems = ranges.map(({ days, label }) => ({ value: String(days), label }));

const toRange = (value: string): Range | undefined =>
  ranges.find(({ days }) => String(days) === value)?.days;

const formatDay = (value: string) =>
  new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" });

type Props = {
  revenueByDay: { date: string; revenueCents: number; orders: number }[];
  windowDays: number;
  onWindowDaysChange: (days: Range) => void;
};

export function RevenueChart({ revenueByDay, windowDays, onWindowDaysChange }: Props) {
  const { currency } = useSettings();
  const chartConfig = {
    revenue: { label: `Revenue (${currency})`, color: "var(--primary)" },
    orders: { label: "Orders", color: "var(--chart-2)" },
  } satisfies ChartConfig;
  // The chart plots whole currency units.
  const data = revenueByDay.map(({ revenueCents, ...point }) => ({
    ...point,
    revenue: revenueCents / 100,
  }));
  const selected = String(windowDays);

  const changeRange = (value: string | null) => {
    const range = value === null ? undefined : toRange(value);
    if (range) onWindowDaysChange(range);
  };

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Revenue and orders</CardTitle>
        <CardDescription>
          <span className="hidden @xl/card:block">Last {windowDays} days</span>
          <span className="@xl/card:hidden">{windowDays}d</span>
        </CardDescription>
        <CardAction>
          <ToggleGroup
            value={[selected]}
            onValueChange={(value) => changeRange(value[0] ?? null)}
            variant="outline"
            className="hidden @3xl/card:flex"
          >
            {ranges.map(({ days, label }) => (
              <ToggleGroupItem key={days} value={String(days)}>
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Select items={rangeItems} value={selected} onValueChange={changeRange}>
            <SelectTrigger size="sm" aria-label="Time range" className="w-40 @3xl/card:hidden">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {rangeItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="fillRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-revenue)" stopOpacity={0.8} />
                <stop offset="95%" stopColor="var(--color-revenue)" stopOpacity={0.1} />
              </linearGradient>
              <linearGradient id="fillOrders" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-orders)" stopOpacity={0.6} />
                <stop offset="95%" stopColor="var(--color-orders)" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={formatDay}
            />
            {/* Revenue and orders have different units, so each gets its own scale. */}
            <YAxis yAxisId="revenue" hide />
            <YAxis yAxisId="orders" orientation="right" hide />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelFormatter={(value) => formatDay(String(value))}
                  indicator="dot"
                />
              }
            />
            <Area
              yAxisId="orders"
              dataKey="orders"
              type="monotone"
              fill="url(#fillOrders)"
              stroke="var(--color-orders)"
            />
            <Area
              yAxisId="revenue"
              dataKey="revenue"
              type="monotone"
              fill="url(#fillRevenue)"
              stroke="var(--color-revenue)"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
