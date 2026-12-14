import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
    // The tests share one Postgres database and each creates its own isolated event.
    fileParallelism: false,
    testTimeout: 30_000,
  },
});
