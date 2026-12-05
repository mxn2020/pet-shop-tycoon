import { defineConfig } from "vite";

/** A static build: dist/ is plain files. Build flags: PLATFORM (local | crazygames | gamedistribution | itch) and ADS_ENABLED (false in Basic Launch). */
export default defineConfig({
  base: "./",
  define: {
    __PLATFORM__: JSON.stringify(process.env.PLATFORM ?? "local"),
    __ADS_ENABLED__: JSON.stringify(process.env.ADS_ENABLED === "true"),
  },
  build: { target: "es2020", outDir: "dist", chunkSizeWarningLimit: 400 },
});
