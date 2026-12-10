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

const port = process.env.PW_PORT ?? "3100"; // PW_PORT lets parallel worktrees avoid each other's server

export default defineConfig({
  testDir: "./tests",
  // the gate builds first; the static export is served as-is
  webServer: {
    command: `python3 -m http.server ${port} --directory out`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
  },
  use: { baseURL: `http://localhost:${port}` },
  projects: Object.entries(browsers).flatMap(([browser, device]) =>
    Object.entries(viewports).map(([vp, viewport]) => ({
      name: `${browser}-${vp}`,
      use: { ...device, viewport },
    })),
  ),
});
