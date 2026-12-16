import type { StoreSettings } from "./store-api.ts";

/** Title, description and social preview of a store page. */
export const pageMetadata = ({
  settings,
  title,
  description = settings.tagline,
  path,
  imageUrl,
}: {
  settings: Pick<StoreSettings, "storeName" | "tagline" | "publicUrl">;
  /** Leave out on the front page, whose title is the store's name. */
  title?: string;
  description?: string;
  /** Without the filters and other variants of the page. */
  path: string;
  imageUrl?: string | null;
}) => {
  const fullTitle = title ? `${title} | ${settings.storeName}` : settings.storeName;
  const url = new URL(path, settings.publicUrl).toString();

  return {
    meta: [
      { title: fullTitle },
      { name: "description", content: description },
      { property: "og:title", content: title ?? settings.storeName },
      { property: "og:description", content: description },
      { property: "og:site_name", content: settings.storeName },
      { property: "og:url", content: url },
      { property: "og:type", content: "website" },
      ...(imageUrl ? [{ property: "og:image", content: imageUrl }] : []),
    ],
    links: [{ rel: "canonical", href: url }],
  };
};

/** For pages that belong to one visitor: carts, checkout and orders. */
export const privatePageMetadata = (title: string, storeName: string | undefined) => ({
  meta: [
    { title: storeName ? `${title} | ${storeName}` : title },
    { name: "robots", content: "noindex" },
  ],
});
