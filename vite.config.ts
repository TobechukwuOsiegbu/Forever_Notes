import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

const IGNORED_NITRO_WARNING_CODES = new Set([
  "EVAL",
  "CIRCULAR_DEPENDENCY",
  "THIS_IS_UNDEFINED",
  "EMPTY_BUNDLE",
]);

export default defineConfig(({ command }) => ({
  envPrefix: ["VITE_"],
  css: {
    transformer: "lightningcss",
  },
  resolve: {
    alias: {
      "@": `${process.cwd()}/src`,
    },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
    ],
    ignoreOutdatedRequests: true,
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true,
    hmr: false,
  },
  plugins: [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      // Redirect TanStack Start's bundled server entry to src/server.ts (SSR error wrapper & health check).
      server: { entry: "server" },
    }),
    ...(command === "build"
      ? [
          nitro({
            preset: "node-server",
            rolldownConfig: {
              onwarn(warning, warn) {
                if (IGNORED_NITRO_WARNING_CODES.has(warning.code ?? "")) {
                  return;
                }
                if (
                  warning.code === "MODULE_LEVEL_DIRECTIVE" &&
                  typeof warning.message === "string" &&
                  warning.message.includes("use client")
                ) {
                  return;
                }
                warn(warning);
              },
            },
          }),
        ]
      : []),
    viteReact(),
  ],
}));
