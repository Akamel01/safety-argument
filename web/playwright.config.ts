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
  use: { baseURL: `http://localhost:${port}`, locale: "en" }, // locale en only (SC-013)
  // note: the three R1 specs (a11y-all, journeys-r1, reflow) also run under the unfiltered `playwright` gate step against the
  // prototype build, besides the plain-r1 step; the double run is accepted (gate.sh names them by path, so no testIgnore).
  projects: [
    ...Object.entries(browsers).flatMap(([browser, device]) =>
      Object.entries(viewports).map(([vp, viewport]) => ({
        name: `${browser}-${vp}`,
        use: { ...device, viewport },
      })),
    ),
    // an iOS-sized WebKit (375x667, touch); screenshots and journeys run at 375 and 1280, the reflow test at 320
    // (only the R1 cross-cutting specs run here; the screen specs already run on webkit at 375 and 1280)
    { name: "webkit-ios", use: { ...devices["iPhone SE"] }, testMatch: /e2e\/(a11y-all|journeys-r1|reflow)\.spec\.ts/ },
  ],
});
