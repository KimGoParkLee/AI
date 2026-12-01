// 테스트용 정적 서버. vercel.json의 헤더를 그대로 적용해 배포와 같은 CSP 아래에서 확인한다.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const SITE_DIR = path.resolve(process.env.SITE_DIR || path.join(here, "..", "soil-prescription", "site"));
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

function configHeaders() {
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(SITE_DIR, "vercel.json"), "utf8"));
    return (cfg.headers || [])
      .filter((rule) => rule.source === "/(.*)")
      .flatMap((rule) => rule.headers.map((h) => [h.key, h.value]));
  } catch {
    return [];
  }
}

export function createServer() {
  const headers = configHeaders();
  return http.createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
      res.writeHead(400).end("bad request");
      return;
    }
    if (pathname.includes("\0")) {
      res.writeHead(400).end("bad request");
      return;
    }
    if (pathname.endsWith("/")) pathname += "index.html";
    const file = path.resolve(SITE_DIR, "." + path.sep + pathname);
    // 경로 탈출 방지: 해석한 경로가 사이트 폴더 안이어야 한다.
    if (file !== SITE_DIR && !file.startsWith(SITE_DIR + path.sep)) {
      res.writeHead(403).end("forbidden");
      return;
    }
    fs.readFile(file, (err, body) => {
      if (err) {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found");
        return;
      }
      res.writeHead(200, {
        "content-type": TYPES[path.extname(file)] || "application/octet-stream",
        "cache-control": "no-store",
        ...Object.fromEntries(headers),
      });
      res.end(body);
    });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4173);
  createServer().listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
}
