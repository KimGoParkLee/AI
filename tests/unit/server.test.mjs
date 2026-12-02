import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { createServer, sourceToRegExp, loadHeaderRules, SITE_DIR } from "../server.mjs";

const request = (server, method, rawPath) =>
  new Promise((resolve, reject) => {
    const { port } = server.address();
    const req = http.request({ host: "127.0.0.1", port, method, path: rawPath }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() }));
    });
    req.setTimeout(3000, () => req.destroy(new Error("응답이 없습니다(서버가 멈췄을 수 있음): " + rawPath)));
    req.on("error", reject);
    req.end();
  });
const listen = (server) => new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));

test("M04 사이트 폴더 밖 실제 파일은 두 단계 위여도 내주지 않는다", async () => {
  const repoPackage = path.resolve(SITE_DIR, "..", "..", "package.json");
  assert.ok(fs.existsSync(repoPackage), "두 단계 위에 실제 파일이 있어야 이 시험이 의미가 있다");
  const server = await listen(createServer());
  try {
    for (const p of ["/../../package.json", "/..%2f..%2fpackage.json", "/%2e%2e/%2e%2e/package.json", "/a/../../../package.json"]) {
      const res = await request(server, "GET", p);
      assert.ok([403, 404].includes(res.status), p + " → " + res.status);
      assert.doesNotMatch(res.body, /"name": "earthmatch"/, p);
    }
    assert.equal((await request(server, "GET", "/index.html")).status, 200);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});

test("M04 이름이 접두사로 겹치는 형제 폴더, 심볼릭 링크, 잘못된 경로를 막는다", async () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "em-server-"));
  try {
    fs.mkdirSync(path.join(base, "site"));
    fs.mkdirSync(path.join(base, "site-secret"));
    fs.mkdirSync(path.join(base, "outside"));
    fs.writeFileSync(path.join(base, "site", "index.html"), "<p>ok</p>");
    fs.writeFileSync(path.join(base, "site-secret", "secret.txt"), "SECRET");
    fs.writeFileSync(path.join(base, "outside", "secret.txt"), "SECRET");
    fs.symlinkSync(path.join(base, "outside"), path.join(base, "site", "link"));
    const server = await listen(createServer({ siteDir: path.join(base, "site") }));
    try {
      const get = (p) => request(server, "GET", p);
      assert.equal((await get("/../site-secret/secret.txt")).status, 403);
      assert.equal((await get("/link/secret.txt")).status, 403); // realpath 확인
      assert.equal((await get("/%00")).status, 400);
      assert.equal((await get("/%E0%A4%A")).status, 400);
      assert.equal((await get("/missing.html")).status, 404);
      const ok = await get("/");
      assert.equal(ok.status, 200);
      assert.equal(ok.body, "<p>ok</p>");
      assert.equal((await get("/index.html?x=1#y")).status, 200);
      const head = await request(server, "HEAD", "/index.html");
      assert.equal(head.status, 200);
      assert.equal(head.body, "");
      for (const method of ["POST", "PUT", "DELETE", "PATCH", "OPTIONS"]) {
        const res = await request(server, method, "/index.html");
        assert.equal(res.status, 405, method);
        assert.equal(res.headers.allow, "GET, HEAD");
      }
    } finally {
      server.close();
    server.closeAllConnections();
    }
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test("M04 vercel.json의 모든 source 규칙을 적용하고 모르는 규칙은 시작에 실패한다", async () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "em-server-"));
  try {
    const site = path.join(base, "site");
    fs.mkdirSync(path.join(site, "assets"), { recursive: true });
    fs.writeFileSync(path.join(site, "index.html"), "x");
    fs.writeFileSync(path.join(site, "assets", "a.js"), "y");
    const write = (cfg) => fs.writeFileSync(path.join(site, "vercel.json"), JSON.stringify(cfg));
    write({ headers: [
      { source: "/(.*)", headers: [{ key: "X-All", value: "1" }] },
      { source: "/assets/(.*)", headers: [{ key: "X-Assets", value: "1" }, { key: "X-All", value: "2" }] },
      { source: "/:path*", headers: [{ key: "X-Path", value: "p" }] },
      { source: "/index.html", headers: [{ key: "X-Exact", value: "e" }] },
    ] });
    const server = await listen(createServer({ siteDir: site }));
    try {
      const a = await request(server, "GET", "/assets/a.js");
      assert.deepEqual([a.headers["x-all"], a.headers["x-assets"], a.headers["x-path"], a.headers["x-exact"]], ["2", "1", "p", undefined]);
      const i = await request(server, "GET", "/index.html");
      assert.deepEqual([i.headers["x-all"], i.headers["x-assets"], i.headers["x-path"], i.headers["x-exact"]], ["1", undefined, "p", "e"]);
    } finally {
      server.close();
    server.closeAllConnections();
    }
    for (const bad of [
      { headers: [{ source: "/a/(?!b)", headers: [] }] },
      { headers: [{ source: "/a", has: [{ type: "header", key: "x" }], headers: [{ key: "a", value: "b" }] }] },
      { headers: [{ source: "a", headers: [] }] },
      { rewrites: [{ source: "/a", destination: "/b" }] },
      { headers: [{ source: "/a", headers: [{ key: "a" }] }] },
    ]) {
      write(bad);
      assert.throws(() => createServer({ siteDir: site }), /지원하지 않는|형식/, JSON.stringify(bad));
    }
    assert.ok(sourceToRegExp("/(.*)").test("/anything/at/all"));
    assert.ok(!sourceToRegExp("/assets/(.*)").test("/other"));
    assert.deepEqual(loadHeaderRules(base), []);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});
