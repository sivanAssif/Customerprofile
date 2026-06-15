import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Integration tests — מול Postgres אמיתי (דורש `npm run db:dev` רץ).
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    globals: true,
    include: ["tests/integration/**/*.test.ts"],
    setupFiles: ["./tests/setup.ts"],
    fileParallelism: false,
    testTimeout: 20000,
  },
});
