import { defineConfig, lazyPlugins, loadEnv } from "vite-plus";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

const config = defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    fmt: {
      ignorePatterns: ["**/routeTree.gen.ts"],
    },
    lint: {
      jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
      rules: { "vite-plus/prefer-vite-plus-imports": "error" },
      options: { typeAware: true, typeCheck: true },
      ignorePatterns: ["**/routeTree.gen.ts"],
    },
    resolve: { tsconfigPaths: true, "@": path.resolve(__dirname, "./src") },
    plugins: lazyPlugins(() => [
      devtools(),
      tailwindcss(),
      tanstackRouter({ target: "react", autoCodeSplitting: true }),
      viteReact(),
    ]),
    test: {
      exclude: ["**/node_modules/**", "**/dist/**", "e2e/**"],
    },
    staged: {
      "*": "vp check --fix",
    },
    server: {
      proxy: {
        "/api/": env.API_TARGET,
      },
    },
  };
});

export default config;
