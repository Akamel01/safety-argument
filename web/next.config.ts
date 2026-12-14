import type { NextConfig } from "next";

const gallery = process.env.NEXT_PUBLIC_GALLERY === "1";
// owner (R2) and skeleton pages are page.proto.tsx: routes only in the prototype build (R1 ships guest pages only)
const proto = process.env.NEXT_PUBLIC_STATE_SWITCH === "1";

const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  // the gallery page is app/gallery/page.gallery.tsx: it is a route only when this extension is listed, so a plain build has no /gallery
  pageExtensions: ["tsx", "ts", ...(gallery ? ["gallery.tsx"] : []), ...(proto ? ["proto.tsx"] : [])],
  // always define the prototype flag ("0" when unset) so a plain build folds the state switch away
  env: { NEXT_PUBLIC_STATE_SWITCH: process.env.NEXT_PUBLIC_STATE_SWITCH ?? "0" },
};

export default config;
