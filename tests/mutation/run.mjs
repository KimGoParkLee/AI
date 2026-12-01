// 변이 시험: 제품 코드를 문자열 치환으로 한 군데씩 망가뜨리고, 시험이 그것을 잡는지(killed) 확인한다.
// 임시 사본에서만 실행하므로 작업 트리는 건드리지 않는다. 바꿀 문자열이 없으면(NOMATCH) 실패한다.
//   npm run test:mutation                 전체
//   npm run test:mutation -- --only A3    id가 정규식에 맞는 것만
//   npm run test:mutation -- --list       정의만 확인(치환 대상이 있는지 검사)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import mutants from "./mutants.mjs";
import equivalent from "./equivalent.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const only = args.includes("--only") ? new RegExp(args[args.indexOf("--only") + 1]) : null;
const listOnly = args.includes("--list");

const ids = mutants.map((m) => m[0].split(" ")[0]);
if (new Set(ids).size !== ids.length) throw new Error("변이 id가 겹칩니다");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "em-mutation-"));
const skip = /(^|\/)(node_modules|\.git|test-results|playwright-report|docs)(\/|$)/;
fs.cpSync(root, tmp, { recursive: true, filter: (src) => !skip.test(path.relative(root, src)) });
fs.symlinkSync(path.join(root, "node_modules"), path.join(tmp, "node_modules"));

const original = new Map();
const read = (file) => {
  if (!original.has(file)) original.set(file, fs.readFileSync(path.join(tmp, file), "utf8"));
  return original.get(file);
};
const unitFiles = fs.readdirSync(path.join(tmp, "tests/unit")).filter((f) => f.endsWith(".test.mjs")).map((f) => "tests/unit/" + f);
let port = 4600 + Math.floor(Math.random() * 200);
const results = [];

function runTests() {
  // 변이 때문에 서버가 멈추면 시험이 끝나지 않을 수 있어 시간 상한을 둔다(상한을 넘으면 잡은 것으로 본다).
  const unit = spawnSync(process.execPath, ["--test", "--test-timeout=60000", ...unitFiles], { cwd: tmp, encoding: "utf8", timeout: 180000 });
  if (unit.status !== 0) {
    const m = (unit.stdout || "").match(/^✖ (.+?) \(/m);
    return "KILLED-unit " + (m ? m[1] : "");
  }
  const e2e = spawnSync(
    "npx",
    ["playwright", "test", "--project=chromium", "--workers=2", "--reporter=line", "--max-failures=1", "--grep-invert", "a11y|가로 넘침"],
    { cwd: tmp, encoding: "utf8", env: { ...process.env, PORT: String(port++), CI: "" }, timeout: 600000 },
  );
  if (e2e.status === 0) return "SURVIVED";
  const m = ((e2e.stdout || "") + (e2e.stderr || "")).match(/^\s+1\) \[chromium\] › (.+)$/m);
  return "KILLED-e2e " + (m ? m[1].replace(/\s*─+\s*$/, "") : "");
}

for (const [id, file, from, to] of mutants) {
  const key = id.split(" ")[0];
  if (only && !only.test(key)) continue;
  const src = read(file);
  const count = src.split(from).length - 1;
  if (count === 0) {
    results.push([id, "NOMATCH"]);
    console.log(id, "=> NOMATCH");
    continue;
  }
  if (listOnly) {
    results.push([id, "OK" + (count > 1 ? ` (첫 번째 / ${count}곳)` : "")]);
    continue;
  }
  fs.writeFileSync(path.join(tmp, file), src.replace(from, () => to));
  let status;
  try {
    status = runTests();
  } finally {
    fs.writeFileSync(path.join(tmp, file), src);
  }
  results.push([id, status]);
  console.log(id, "=>", status);
}
fs.rmSync(tmp, { recursive: true, force: true });

const out = path.join(root, "test-results");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "mutation.tsv"), results.map((r) => r.join("\t")).join("\n") + "\n");

const killed = results.filter((r) => r[1].startsWith("KILLED")).length;
const survived = results.filter((r) => r[1].startsWith("SURVIVED"));
const equiv = survived.filter((r) => equivalent[r[0].split(" ")[0]]);
const real = survived.filter((r) => !equivalent[r[0].split(" ")[0]]);
const nomatch = results.filter((r) => r[1] === "NOMATCH");
if (!listOnly) {
  console.log(`\n변이 ${results.length}개: 잡음 ${killed}, 동치로 판단한 생존 ${equiv.length}, 진짜 생존 ${real.length}, 치환 대상 없음 ${nomatch.length}`);
  for (const [id] of equiv) console.log("  동치 " + id + " — " + equivalent[id.split(" ")[0]]);
  for (const [id] of real) console.log("  생존 " + id);
}
process.exit(real.length || nomatch.length ? 1 : 0);
