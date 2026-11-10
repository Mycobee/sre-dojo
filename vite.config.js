import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  if (!env.ANTHROPIC_API_KEY) console.warn("ANTHROPIC_API_KEY is not set. Copy .env.example to .env.");
  return {
    plugins: [vue(), tailwindcss()],
    server: {
      // The key is added here, server-side, so it never reaches the browser.
      proxy: {
        "/api/messages": {
          target: "https://api.anthropic.com",
          changeOrigin: true,
          rewrite: () => "/v1/messages",
          headers: { "x-api-key": env.ANTHROPIC_API_KEY || "", "anthropic-version": "2023-06-01" },
        },
      },
    },
  };
});
