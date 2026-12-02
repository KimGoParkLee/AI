// 테스트용 정적 서버. vercel.json의 헤더를 배포와 같은 규칙으로 적용해 같은 CSP 아래에서 확인한다.
// 모르는 설정(지원하지 않는 source 문법, 헤더 외 규칙)을 만나면 조용히 넘어가지 않고 시작에 실패한다.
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

// vercel.json의 source 패턴을 정규식으로 바꾼다. 지원: 글자 그대로, "(.*)", ":name*".
export function sourceToRegExp(source) {
  if (typeof source !== "string" || !source.startsWith("/")) throw new Error("지원하지 않는 source: " + JSON.stringify(source));
  const token = /\(\.\*\)|:[A-Za-z_][A-Za-z0-9_]*\*|[A-Za-z0-9\-._~/%]+/g;
  const parts = source.match(token) || [];
  if (parts.join("") !== source) throw new Error("지원하지 않는 source 문법: " + source);
  const body = parts
    .map((p) => (p === "(.*)" || p.startsWith(":") ? ".*" : p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
    .join("");
  return new RegExp("^" + body + "$");
}

export function loadHeaderRules(siteDir) {
  const file = path.join(siteDir, "vercel.json");
  if (!fs.existsSync(file)) return [];
  const cfg = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const key of Object.keys(cfg)) {
    if (key !== "headers" && key !== "$schema") throw new Error("지원하지 않는 vercel.json 설정: " + key);
  }
  return (cfg.headers || []).map((rule) => {
    for (const key of Object.keys(rule)) {
      if (key !== "source" && key !== "headers") throw new Error("지원하지 않는 headers 규칙 항목: " + key);
    }
    if (!Array.isArray(rule.headers) || rule.headers.some((h) => typeof h.key !== "string" || typeof h.value !== "string")) {
      throw new Error("headers 규칙의 형식이 맞지 않습니다: " + rule.source);
    }
    return { match: sourceToRegExp(rule.source), headers: rule.headers.map((h) => [h.key, h.value]) };
  });
}

export function createServer({ siteDir = SITE_DIR } = {}) {
  const root = path.resolve(siteDir);
  const rules = loadHeaderRules(root);
  const realRoot = fs.realpathSync(root);
  const headersFor = (pathname) => Object.fromEntries(rules.filter((r) => r.match.test(pathname)).flatMap((r) => r.headers));
  return http.createServer((req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { allow: "GET, HEAD", "content-type": "text/plain; charset=utf-8" }).end("method not allowed");
      return;
    }
    // URL 정규화(.. 정리)에 기대지 않고 요청의 원래 경로를 직접 풀어 검사한다.
    const rawPath = String(req.url).split(/[?#]/)[0];
    let pathname;
    try {
      pathname = decodeURIComponent(rawPath);
    } catch {
      res.writeHead(400).end("bad request");
      return;
    }
    if (pathname.includes("\0")) {
      res.writeHead(400).end("bad request");
      return;
    }
    if (pathname.endsWith("/")) pathname += "index.html";
    const file = path.resolve(root, "." + path.sep + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) {
      res.writeHead(403).end("forbidden");
      return;
    }
    fs.realpath(file, (rerr, real) => {
      if (rerr) {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found");
        return;
      }
      // 심볼릭 링크로 사이트 폴더 밖을 가리켜도 내주지 않는다.
      if (real !== realRoot && !real.startsWith(realRoot + path.sep)) {
        res.writeHead(403).end("forbidden");
        return;
      }
      fs.readFile(real, (err, body) => {
        if (err) {
          res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found");
          return;
        }
        res.writeHead(200, {
          "content-type": TYPES[path.extname(real)] || "application/octet-stream",
          "cache-control": "no-store",
          ...headersFor(pathname),
        });
        res.end(req.method === "HEAD" ? undefined : body);
      });
    });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4173);
  createServer().listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
}
