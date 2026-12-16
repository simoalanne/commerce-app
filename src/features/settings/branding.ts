type Branding = { primaryColor: string | null; primaryForegroundColor: string | null };

/** The store's own colors, over the theme's. The API accepts only hex colors. */
export const brandingStyles = ({ primaryColor, primaryForegroundColor }: Branding) => {
  const overrides = [
    ...(primaryColor ? [`--primary:${primaryColor}`] : []),
    ...(primaryForegroundColor ? [`--primary-foreground:${primaryForegroundColor}`] : []),
  ];
  return overrides.length > 0 ? `:root{${overrides.join(";")}}` : "";
};
