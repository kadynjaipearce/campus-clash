import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: "http://localhost:3000" },
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    // Fixture suggestions keep e2e free and deterministic. A dev server you started yourself keeps its own env.
    env: { OPENROUTER_API_KEY: "" },
  },
});
