import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

// BUILD_TARGET=hub (default) or cg picks the @geenius/shell adapter; the other build's code is never bundled. Ads stay off (ADS_ENABLED=true switches the compile-time flag on).
const target = process.env.BUILD_TARGET === "cg" ? "cg" : "hub";

export default defineConfig({
  base: "./",
  define: { __ADS_ENABLED__: JSON.stringify(process.env.ADS_ENABLED === "true") },
  resolve: { alias: { "@geenius/shell": fileURLToPath(new URL(`../geenius-hub/shell/${target}.js`, import.meta.url)) } },
  build: { target: "es2020", outDir: target === "cg" ? "dist-cg" : "dist", chunkSizeWarningLimit: 400 },
});
