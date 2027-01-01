// Settings for the automatic tests. Run them with:  npm test
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  timeout: 45000,
  workers: 3,
  reporter: "list",
  use: {
    // SITE=https://... npm test   checks the live site instead of this folder
    baseURL: process.env.SITE || "http://localhost:8123/",
    channel: "chrome",
    launchOptions: { args: process.platform === "darwin" ? ["--use-angle=metal"] : [] }
  },
  webServer: process.env.SITE ? undefined : { command: "node tools/serve.mjs 8123", port: 8123, reuseExistingServer: true }
});
