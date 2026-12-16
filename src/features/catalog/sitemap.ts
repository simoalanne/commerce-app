import type { AppDeps } from "@/server/context.ts";
import { localize } from "@/server/localized-fields.ts";

import {
  activeStorefrontProductWhere,
  activeStorefrontVendorWhere,
} from "./storefront-visibility.ts";

const escapeXml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

/** The pages search engines should know: home, the lists, every product and every vendor. */
export const serveSitemap = async ({ db, env }: Pick<AppDeps, "db" | "env">) => {
  const products = await db.query.product.findMany({
    where: activeStorefrontProductWhere(),
    columns: { slug: true, updatedAt: true },
    orderBy: { id: "asc" },
  });

  const vendors = await db.query.vendor.findMany({
    where: activeStorefrontVendorWhere(),
    columns: { slug: true, updatedAt: true },
    orderBy: { id: "asc" },
  });

  const pages: { path: string; updatedAt?: string }[] = [
    { path: "/" },
    { path: "/products" },
    { path: "/vendors" },
    ...vendors.map(({ slug, updatedAt }) => ({
      path: `/vendors/${encodeURIComponent(slug)}`,
      updatedAt,
    })),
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

/** Keeps search engines out of pages that are personal or not content. */
export const serveRobots = ({ env }: Pick<AppDeps, "env">) =>
  new Response(
    [
      "User-agent: *",
      ...["/admin", "/api/", "/checkout", "/orders/"].map((path) => `Disallow: ${path}`),
      `Sitemap: ${new URL("/sitemap.xml", env.PUBLIC_URL)}`,
      "",
    ].join("\n"),
    { headers: { "content-type": "text/plain" } },
  );
