import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

const publicRoot = path.resolve(import.meta.dirname, "public");
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
};

export default defineConfig({
  plugins: [
    {
      name: "vaultline-serve-public",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const urlPath = (req.url || "/").split("?")[0];
          if (urlPath.startsWith("/api")) return next();

          const mapped =
            urlPath === "/"
              ? "index.html"
              : urlPath === "/console" || urlPath === "/console/"
              ? "console.html"
              : urlPath.replace(/^\/+/, "");

          const filePath = path.resolve(publicRoot, mapped);
          if (!filePath.startsWith(publicRoot) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
            return next();
          }

          const ext = path.extname(filePath).toLowerCase();
          res.statusCode = 200;
          res.setHeader("Content-Type", mimeTypes[ext] || "application/octet-stream");
          fs.createReadStream(filePath).pipe(res);
        });
      },
    },
  ],
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
});
