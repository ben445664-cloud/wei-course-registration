#!/usr/bin/env node
// 匯入腳本：讀 Chat 端輸出的 batch JSON，逐筆 INSERT 進 D1 posts（status=draft）。
//
// 用法：
//   node scripts/import.mjs content/2026-06-W1.json --remote
//   node scripts/import.mjs content/2026-06-W1.json --local
//   加 --strict 時，內容規則(第2節)的警告會讓匯入中止。
//
// 防重複：schema 對 (batch_id, scheduled_at, slot) 建了 UNIQUE index，
// 這支用 INSERT OR IGNORE，所以同一批重複匯入不會塞重複資料。

import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const DB_NAME = "threads-posts";
const SLOTS = ["morning", "micro", "short", "medium", "long", "night"];
const SIGNED_SLOTS = ["short", "medium", "long"];
// 無數字標準(2.3)：這些關鍵字旁邊出現數字 = 高機率是「需要對到真實」的數據
const NUMERIC_RISK_KEYWORDS = ["勝率", "餘額", "損益", "賺賠", "賺", "賠", "振幅", "點數", "進度", "報酬率", "獲利", "虧損"];

function die(msg) {
  console.error("✗ " + msg);
  process.exit(1);
}

function sqlStr(s) {
  // SQLite 字串字面值：單引號加倍跳脫；保留原始換行（D1 接受字串內的真實換行）
  return "'" + String(s).replace(/'/g, "''") + "'";
}

function charLen(line) {
  // 以字元數計（規則：一行不超過 18 字），用展開避免 surrogate pair 誤算
  return [...line].length;
}

// 內容規則檢查 -> 回傳 warnings 陣列
function lintPost(p, idx) {
  const warns = [];
  const where = `[#${idx} ${p.slot} ${p.scheduled_at}]`;
  const body = p.body || "";

  // Markdown 符號
  if (/(^|\n)\s*[#>\-]\s/.test(body) || /[*#]/.test(body)) {
    warns.push(`${where} 疑似含 Markdown 符號(# * > -)，純文字貼文不應出現`);
  }
  // 笑死
  if (body.includes("笑死")) warns.push(`${where} 含「笑死」(規則禁止)`);
  // 一行不超過 18 字
  body.split("\n").forEach((line, i) => {
    if (charLen(line.trim()) > 18) {
      warns.push(`${where} 第 ${i + 1} 行超過 18 字：「${line.trim().slice(0, 24)}…」`);
    }
  });
  // 主力內容簽名
  if (SIGNED_SLOTS.includes(p.slot)) {
    if (!body.includes("我是韋大，我不偉大")) warns.push(`${where} 缺結尾簽名「我是韋大，我不偉大」`);
    if (!body.includes("建議先追蹤")) warns.push(`${where} 缺「建議先追蹤」`);
  }
  // 無數字標準
  for (const kw of NUMERIC_RISK_KEYWORDS) {
    const i = body.indexOf(kw);
    if (i > -1) {
      const around = body.slice(Math.max(0, i - 6), i + kw.length + 6);
      if (/[0-9０-９]/.test(around)) {
        warns.push(`${where} 「${kw}」附近出現數字，疑似違反無數字標準(2.3)：…${around}…`);
      }
    }
  }
  // 旗艦課不提
  if (body.includes("56,980") || body.includes("56980")) {
    warns.push(`${where} 出現旗艦課價格 56,980（預寫批次不提）`);
  }
  return warns;
}

function main() {
  const args = process.argv.slice(2);
  const strict = args.includes("--strict");
  const local = args.includes("--local");
  const remote = args.includes("--remote");
  const file = args.find((a) => !a.startsWith("--"));

  if (!file) die("請指定 JSON 檔，例如：node scripts/import.mjs content/2026-06-W1.json --remote");
  if (!local && !remote) die("請加 --local 或 --remote");

  let data;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    die(`讀取/解析 JSON 失敗：${e.message}`);
  }

  if (!data.batch_id) die("JSON 缺 batch_id");
  if (!Array.isArray(data.posts) || data.posts.length === 0) die("JSON 缺 posts 陣列");

  // 驗證 + lint
  const allWarns = [];
  data.posts.forEach((p, i) => {
    for (const f of ["post_date", "slot", "type", "scheduled_at", "body"]) {
      if (!p[f]) die(`第 ${i} 篇缺欄位：${f}`);
    }
    if (!SLOTS.includes(p.slot)) die(`第 ${i} 篇 slot 不合法：${p.slot}`);
    allWarns.push(...lintPost(p, i));
  });

  if (allWarns.length) {
    console.warn("⚠ 內容規則警告：");
    for (const w of allWarns) console.warn("  - " + w);
    if (strict) die(`--strict 模式：有 ${allWarns.length} 個警告，已中止匯入`);
    console.warn("（非 strict 模式，仍會匯入。請人工確認上述項目）\n");
  }

  // 組 SQL
  const values = data.posts
    .map((p) => {
      return `(${sqlStr(data.batch_id)}, ${sqlStr(data.theme || "")}, ${sqlStr(p.post_date)}, ${sqlStr(
        p.slot
      )}, ${sqlStr(p.type)}, ${sqlStr(p.scheduled_at)}, ${sqlStr(p.body)}, 'draft')`;
    })
    .join(",\n");

  const sql = `INSERT OR IGNORE INTO posts
  (batch_id, theme, post_date, slot, type, scheduled_at, body, status)
VALUES
${values};`;

  const dir = mkdtempSync(join(tmpdir(), "tap-import-"));
  const sqlFile = join(dir, "import.sql");
  writeFileSync(sqlFile, sql, "utf8");

  const target = remote ? "--remote" : "--local";
  console.log(`→ 匯入 ${data.posts.length} 篇（batch_id=${data.batch_id}）到 D1 ${target} …`);

  try {
    const out = execFileSync(
      "npx",
      ["wrangler", "d1", "execute", DB_NAME, target, `--file=${sqlFile}`, "--yes"],
      { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" }
    );
    process.stdout.write(out);
  } catch (e) {
    process.stderr.write(e.stdout || "");
    process.stderr.write(e.stderr || "");
    die("wrangler 執行失敗（檢查是否已 wrangler login、wrangler.toml 的 database_id 是否填好）");
  }

  console.log("✓ 匯入完成。重複的 (batch_id, scheduled_at, slot) 會被自動忽略，不會重塞。");
}

main();
