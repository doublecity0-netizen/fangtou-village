import react from "@vitejs/plugin-react";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { sites } from "./build/sites-vite-plugin";

function staticWorker(): Plugin {
  return {
    name: "static-worker",
    apply: "build",
    async closeBundle() {
      const serverDir = resolve(process.cwd(), "dist", "server");
      await mkdir(serverDir, { recursive: true });
      await writeFile(
        resolve(serverDir, "index.js"),
        `export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    if (response.status !== 404 || request.method !== "GET") return response;
    const accept = request.headers.get("accept") || "";
    if (!accept.includes("text/html")) return response;
    return env.ASSETS.fetch(new Request(new URL("/index.html", request.url), request));
  }
};
`,
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), sites(), staticWorker()],
  build: {
    outDir: "dist/client",
    emptyOutDir: true,
  },
});
