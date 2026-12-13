// S3 static-only (T088, US2, FR-034, SC-012): browsing every guest route issues only same-origin static reads, none to
// an API URL; no Set-Cookie on any response and nothing in cookies or storage.
import { expect, test } from "@playwright/test";

const SKIP = /^\/(owner|gallery)(\/|$)/;

test("every guest journey is same-origin static, cookie-free and storage-free", async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const requests: { url: string; method: string }[] = [];
  const cookieHeaders: string[] = [];
  page.on("request", (r) => requests.push({ url: r.url(), method: r.method() }));
  const pending: Promise<void>[] = [];
  page.on("response", (r) => {
    pending.push(
      r.allHeaders().then((h) => {
        if (h["set-cookie"]) cookieHeaders.push(`${r.url()}: ${h["set-cookie"]}`);
      }, () => undefined),
    );
  });

  // crawl every guest route reachable by links from home
  const seen = new Set<string>();
  const queue = ["/"];
  while (queue.length && seen.size < 80) {
    const path = queue.shift()!;
    if (seen.has(path)) continue;
    seen.add(path);
    await page.goto(path);
    await expect(page.locator("main")).toBeVisible();
    const hrefs = await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href") ?? ""));
    for (const href of hrefs) {
      const u = new URL(href, origin + path);
      if (u.origin === origin && !SKIP.test(u.pathname) && !seen.has(u.pathname)) queue.push(u.pathname);
    }
  }
  for (const route of ["/", "/argument/", "/argument/cae/", "/confidence/", "/methodology/", "/sources/", "/standards/"]) {
    expect([...seen], `${route} was reached`).toContain(route);
  }
  expect([...seen].some((p) => p.startsWith("/claims/"))).toBe(true);

  for (const r of requests) {
    expect(new URL(r.url).origin, `${r.method} ${r.url} is same-origin`).toBe(origin);
    expect(["GET", "HEAD"], `${r.method} ${r.url} is a read`).toContain(r.method); // static hosting answers reads only
    expect(new URL(r.url).pathname, `${r.url} is not an API URL`).not.toMatch(/^\/api(\/|$)/);
  }
  await Promise.all(pending); // every response header read is in before asserting
  expect(cookieHeaders).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  const stored = await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length, cookie: document.cookie }));
  expect(stored).toEqual({ local: 0, session: 0, cookie: "" });
});
