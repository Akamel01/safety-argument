import { expect, type Locator } from "@playwright/test";

/** boundingBox() does not wait, and WebKit reads null mid-hydration: poll until the element measures, then return the box. */
export async function box(l: Locator) {
  let b: Awaited<ReturnType<Locator["boundingBox"]>> = null;
  await expect.poll(async () => (b = await l.boundingBox()) !== null, { message: "element has a bounding box" }).toBe(true);
  return b!;
}
