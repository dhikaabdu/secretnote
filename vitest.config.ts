import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ mode }) => ({
  plugins: [tsconfigPaths()],
  resolve: {
    alias: {
      // `server-only` is a Next.js build-time guard. In Vitest's Node
      // environment, replace it with an empty test-only module.
      "server-only": fileURLToPath(
        new URL("./tests/mocks/server-only.ts", import.meta.url),
      ),
      "@": root,
    },
  },
  test: {
    environment: "node",
    include: ["tests/api/**/*.test.ts"],
    clearMocks: true,
    restoreMocks: true,
    env: loadEnv(mode, process.cwd(), ""),
    fileParallelism: false,
    unstubGlobals: true,
  },
}));
