import { useTranslations } from "use-intl";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/shadcn/alert-dialog";
import type { useCartLines } from "@/features/cart/cart-products.ts";
import type { CartProblem } from "@/features/cart/cart.ts";
import { useSettings } from "@/features/settings/use-settings.ts";
import { formatMoney } from "@/lib/money.ts";

/** Tells what changed since the items were added, and offers to update the cart. */
export function CartProblemDialog({
  problem,
  lines,
  onAccept,
  onClose,
}: {
  problem: CartProblem | null;
  lines: ReturnType<typeof useCartLines>["lines"];
  onAccept: (problem: CartProblem) => void;
  onClose: () => void;
}) {
  const t = useTranslations("cartChanges");
  const changes = useChanges(problem);

  return (
    <AlertDialog open={problem !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("title")}</AlertDialogTitle>
          <AlertDialogDescription>{t("description")}</AlertDialogDescription>
        </AlertDialogHeader>
        <ul className="flex flex-col gap-2 text-sm">
          {changes.map(({ sku, text }) => (
            <li key={sku} className="flex justify-between gap-4 rounded-lg border px-3 py-2">
              <span className="font-medium">
                {lines.find((line) => line.sku === sku)?.product?.name ?? sku}
              </span>
              <span className="text-muted-foreground">{text}</span>
            </li>
          ))}
        </ul>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={() => problem && onAccept(problem)}>
            {t("accept")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const useChanges = (problem: CartProblem | null): { sku: string; text: string }[] => {
  const t = useTranslations("cartChanges");
  const { currency } = useSettings();

  switch (problem?.code) {
    case "PRODUCTS_NOT_PURCHASABLE":
      return problem.data.skus.map((sku) => ({ sku, text: t("unavailable") }));
    case "PRICE_MISMATCH":
      return problem.data.map(({ sku, newUnitPriceCents }) => ({
        sku,
        text: t("price", { price: formatMoney(newUnitPriceCents, currency) }),
      }));
    case "INSUFFICIENT_STOCK":
      return problem.data.map(({ sku, availableStock }) => ({
        sku,
        text: t("stock", { count: availableStock }),
      }));
    case "PURCHASE_LIMIT_EXCEEDED":
      return problem.data.map(({ sku, purchaseLimit }) => ({
        sku,
        text: t("limit", { count: purchaseLimit }),
      }));
    default:
      return [];
  }
};
