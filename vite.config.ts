import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import macros from "unplugin-macros/vite";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // Finds every browser dependency at startup. Vite would otherwise find the
  // ones of a lazy page when it is first opened, and replace React under it.
  optimizeDeps: {
    entries: [
      "src/{components,hooks,lib}/**/*.{ts,tsx}",
      "src/features/*/{ui,admin}/**/*.{ts,tsx}",
      "src/features/cart/**/*.{ts,tsx}",
      "!src/**/*.test.*",
    ],
  },
  plugins: [macros(), tailwindcss(), tanstackStart(), react()],
});
