import { MinusIcon, PlusIcon } from "lucide-react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/shadcn/button";
import { ButtonGroup, ButtonGroupText } from "@/components/shadcn/button-group";

export function QuantityInput({
  value,
  min = 1,
  max,
  size = "lg",
  onChange,
}: {
  value: number;
  min?: number;
  max: number;
  /** Large is for the product page, beside a large button. */
  size?: "lg" | "sm";
  onChange: (value: number) => void;
}) {
  const t = useTranslations("product");
  const buttonSize = size === "lg" ? "size-12" : "size-7";

  return (
    <ButtonGroup aria-label={t("quantity")}>
      <Button
        variant="outline"
        size="icon"
        className={buttonSize}
        aria-label={t("decreaseQuantity")}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        <MinusIcon />
      </Button>
      <ButtonGroupText className="min-w-10 justify-center bg-background tabular-nums">
        <output>{value}</output>
      </ButtonGroupText>
      <Button
        variant="outline"
        size="icon"
        className={buttonSize}
        aria-label={t("increaseQuantity")}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <PlusIcon />
      </Button>
    </ButtonGroup>
  );
}
