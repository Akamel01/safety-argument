import { defineConfig, devices } from "@playwright/test";

const viewports = {
  desktop: { width: 1280, height: 800 },
  mobile: { width: 375, height: 667 },
};
const browsers = {
  chromium: devices["Desktop Chrome"],
  webkit: devices["Desktop Safari"],
  firefox: devices["Desktop Firefox"],
};

export default defineConfig({
  testDir: "./tests/e2e",
  // the gate builds first; the static export is served as-is
  webServer: {
    command: "python3 -m http.server 3100 --directory out",
    url: "http://localhost:3100",
    reuseExistingServer: !process.env.CI,
  },
  use: { baseURL: "http://localhost:3100" },
  projects: Object.entries(browsers).flatMap(([browser, device]) =>
    Object.entries(viewports).map(([vp, viewport]) => ({
      name: `${browser}-${vp}`,
      use: { ...device, viewport },
    })),
  ),
});
