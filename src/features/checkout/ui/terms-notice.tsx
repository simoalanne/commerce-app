import { Link } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

export function TermsNotice() {
  const t = useTranslations("checkout");

  return (
    <p>
      {t.rich("terms", {
        terms: (children) => (
          <Link
            to="/legal/$slug"
            params={{ slug: "terms-of-sale" }}
            target="_blank"
            className="underline underline-offset-2"
          >
            {children}
          </Link>
        ),
      })}
    </p>
  );
}
