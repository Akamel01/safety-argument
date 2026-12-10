import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  // always define the prototype flag ("0" when unset) so a plain build folds the state switch away
  env: { NEXT_PUBLIC_STATE_SWITCH: process.env.NEXT_PUBLIC_STATE_SWITCH ?? "0" },
};

export default config;
