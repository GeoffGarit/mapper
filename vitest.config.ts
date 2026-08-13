import { fileURLToPath, URL } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@mapper/map-renderer": fileURLToPath(new URL("./src/map-renderer/index.ts", import.meta.url)),
      "@mapper/road-routing": fileURLToPath(new URL("./road-routing/src/index.ts", import.meta.url)),
      "@mapper/map-theme-sdk": fileURLToPath(new URL("./sdk/src/index.ts", import.meta.url)),
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    clearMocks: true,
    environment: "node",
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}", "road-routing/src/**/*.ts"],
      exclude: ["src/generated/**"],
      reporter: ["text", "html"],
      reportsDirectory: "coverage",
      thresholds: {
        100: true,
        perFile: true,
      },
    },
  },
});
