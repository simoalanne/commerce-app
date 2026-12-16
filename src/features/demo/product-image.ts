import type { LucideIcon } from "lucide-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const SIZE = 1200;
const ICON_SIZE = 480;

/**
 * A plain illustration: one icon on a tinted background. Made here, so the demo
 * needs no photos, licenses or downloads.
 */
export const createProductImage = (icon: LucideIcon, hue: number) => {
  const offset = (SIZE - ICON_SIZE) / 2;
  const drawing = renderToStaticMarkup(
    createElement(icon, {
      x: offset,
      y: offset,
      size: ICON_SIZE,
      strokeWidth: 1.1,
      stroke: `oklch(0.36 0.07 ${hue})`,
    }),
  );

  return new TextEncoder().encode(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">` +
      `<defs><radialGradient id="light" cx="35%" cy="25%" r="90%">` +
      `<stop offset="0" stop-color="oklch(0.965 0.025 ${hue})"/>` +
      `<stop offset="1" stop-color="oklch(0.87 0.06 ${hue})"/>` +
      `</radialGradient></defs>` +
      `<rect width="${SIZE}" height="${SIZE}" fill="url(#light)"/>` +
      `<ellipse cx="600" cy="880" rx="250" ry="26" fill="oklch(0.5 0.06 ${hue} / 18%)"/>` +
      `${drawing}</svg>`,
  );
};
