import type { AppDeps } from "@/server/context.ts";
import { localize } from "@/server/localized-fields.ts";

import { activeStorefrontProductWhere } from "./storefront-visibility.ts";

const escapeXml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

/** The pages search engines should know: home, the product list and every product. */
export const serveSitemap = async ({ db, env }: Pick<AppDeps, "db" | "env">) => {
  const products = await db.query.product.findMany({
    where: activeStorefrontProductWhere(),
    columns: { slug: true, updatedAt: true },
    orderBy: { id: "asc" },
  });

  const pages: { path: string; updatedAt?: string }[] = [
    { path: "/" },
    { path: "/products" },
    ...products.map(({ slug, updatedAt }) => ({
      path: `/products/${encodeURIComponent(localize(slug, "en") ?? "")}`,
      updatedAt,
    })),
  ];
  const urls = pages.map(
    ({ path, updatedAt }) =>
      `<url><loc>${escapeXml(new URL(path, env.PUBLIC_URL).toString())}</loc>${
        updatedAt ? `<lastmod>${updatedAt}</lastmod>` : ""
      }</url>`,
  );

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
    { headers: { "content-type": "application/xml", "cache-control": "public, max-age=3600" } },
  );
};
