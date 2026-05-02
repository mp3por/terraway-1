import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

export default defineConfig({
  ...base,
  fullyParallel: false,
  forbidOnly: false,
  retries: 0,
  workers: 1,
  use: {
    ...base.use,
    headless: false,
    trace: "on",
    launchOptions: {
      slowMo: 200,
    },
  },
});
