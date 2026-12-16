import { MinusIcon, PlusIcon } from "lucide-react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/shadcn/button";
import { ButtonGroup, ButtonGroupText } from "@/components/shadcn/button-group";

export function QuantityInput({
  value,
  min = 1,
  max,
  size = "icon",
  onChange,
}: {
  value: number;
  min?: number;
  max: number;
  size?: "icon" | "icon-sm";
  onChange: (value: number) => void;
}) {
  const t = useTranslations("product");

  return (
    <ButtonGroup aria-label={t("quantity")}>
      <Button
        variant="outline"
        size={size}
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
        size={size}
        aria-label={t("increaseQuantity")}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <PlusIcon />
      </Button>
    </ButtonGroup>
  );
}
