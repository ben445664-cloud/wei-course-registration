// 審稿頁 /review — 密碼保護、手機友善、純 server-render 表單（不依賴 JS）
// 規格書第五節。

const COOKIE = "tap_session";
const SESSION_MSG = "threads-review-session-v1";

// ---- 認證 ----

async function hmacHex(key, msg) {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function expectedToken(env) {
  if (!env.REVIEW_PASSWORD) throw new Error("未設定 REVIEW_PASSWORD");
  return hmacHex(env.REVIEW_PASSWORD, SESSION_MSG);
}

function parseCookies(request) {
  const header = request.headers.get("Cookie") || "";
  const out = {};
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > -1) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

async function isAuthed(request, env) {
  const cookie = parseCookies(request)[COOKIE];
  if (!cookie) return false;
  return timingSafeEqual(cookie, await expectedToken(env));
}

// ---- HTML ----

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const STYLE = `
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, "PingFang TC", "Noto Sans TC", sans-serif;
    margin: 0; padding: 16px; max-width: 720px; margin-inline: auto;
    background: #f6f7f9; color: #1a1a1a; line-height: 1.5; }
  h1 { font-size: 20px; }
  .meta { color: #666; font-size: 13px; margin-bottom: 8px; }
  .card { background: #fff; border-radius: 12px; padding: 16px; margin-bottom: 16px;
    box-shadow: 0 1px 3px rgba(0,0,0,.08); }
  .tag { display: inline-block; background: #eef; color: #335; border-radius: 6px;
    padding: 2px 8px; font-size: 12px; margin-right: 6px; }
  textarea { width: 100%; min-height: 160px; font-size: 16px; line-height: 1.6;
    padding: 10px; border: 1px solid #ccc; border-radius: 8px; font-family: inherit;
    resize: vertical; }
  .row { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; }
  button { flex: 1; min-width: 120px; font-size: 16px; padding: 12px; border: 0;
    border-radius: 8px; cursor: pointer; }
  .approve { background: #1f9d55; color: #fff; }
  .save { background: #2b6cb0; color: #fff; }
  .delete { background: #fff; color: #c53030; border: 1px solid #f0b4b4; }
  .empty { text-align: center; color: #888; padding: 40px 0; }
  input[type=password] { width: 100%; font-size: 16px; padding: 12px;
    border: 1px solid #ccc; border-radius: 8px; }
  .err { color: #c53030; margin-bottom: 8px; }
  form.inline { display: inline; }
  .topbar { display: flex; justify-content: space-between; align-items: center; }
  .logout { flex: none; min-width: auto; background: transparent; color: #888;
    font-size: 13px; padding: 4px 8px; }
`;

function page(title, inner) {
  return `<!doctype html><html lang="zh-Hant"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>${STYLE}</style>
</head><body>${inner}</body></html>`;
}

function loginPage(error) {
  return page(
    "審稿登入",
    `<h1>韋大審稿</h1>
     ${error ? `<p class="err">${esc(error)}</p>` : ""}
     <form method="POST" action="/review/login" class="card">
       <p class="meta">輸入審稿密碼</p>
       <input type="password" name="password" autocomplete="current-password" autofocus>
       <div class="row"><button class="approve" type="submit">登入</button></div>
     </form>`
  );
}

function listPage(posts) {
  const cards = posts
    .map(
      (p) => `
    <div class="card">
      <div>
        <span class="tag">${esc(p.type)}</span>
        <span class="tag">${esc(p.slot)}</span>
      </div>
      <div class="meta">${esc(p.scheduled_at)}　·　批次 ${esc(p.batch_id)}${
        p.theme ? "　·　" + esc(p.theme) : ""
      }</div>
      <form method="POST" action="/review/save">
        <input type="hidden" name="id" value="${p.id}">
        <textarea name="body">${esc(p.body)}</textarea>
        <div class="row">
          <button class="approve" type="submit" name="action" value="approve">儲存並核准</button>
          <button class="save" type="submit" name="action" value="save">只儲存</button>
        </div>
      </form>
      <form method="POST" action="/review/delete" class="row"
            onsubmit="return confirm('確定刪除這篇？')">
        <input type="hidden" name="id" value="${p.id}">
        <button class="delete" type="submit">刪除</button>
      </form>
    </div>`
    )
    .join("");

  return page(
    "審稿",
    `<div class="topbar">
       <h1>待審稿（${posts.length}）</h1>
       <form method="POST" action="/review/logout"><button class="logout">登出</button></form>
     </div>
     ${posts.length ? cards : `<div class="empty card">目前沒有待審稿的貼文 🎉</div>`}`
  );
}

// ---- 路由 ----

function html(body, status = 200, extraHeaders = {}) {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", ...extraHeaders },
  });
}

function redirect(to, extraHeaders = {}) {
  return new Response(null, { status: 303, headers: { Location: to, ...extraHeaders } });
}

export async function handleReview(request, env, url) {
  const path = url.pathname;
  const method = request.method;

  // 登入
  if (path === "/review/login" && method === "POST") {
    const form = await request.formData();
    const password = form.get("password") || "";
    if (env.REVIEW_PASSWORD && timingSafeEqual(String(password), env.REVIEW_PASSWORD)) {
      const token = await expectedToken(env);
      return redirect("/review", {
        "Set-Cookie": `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=86400`,
      });
    }
    return html(loginPage("密碼錯誤"), 401);
  }

  // 登出
  if (path === "/review/logout" && method === "POST") {
    return redirect("/review", {
      "Set-Cookie": `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`,
    });
  }

  // 以下都需要登入
  if (!(await isAuthed(request, env))) {
    if (method === "POST") return redirect("/review");
    return html(loginPage(null), 200);
  }

  // 核准 / 儲存
  if (path === "/review/save" && method === "POST") {
    const form = await request.formData();
    const id = form.get("id");
    const body = form.get("body");
    const action = form.get("action");
    if (action === "approve") {
      await env.DB.prepare(
        "UPDATE posts SET body=?, status='approved' WHERE id=? AND status='draft'"
      )
        .bind(body, id)
        .run();
    } else {
      await env.DB.prepare("UPDATE posts SET body=? WHERE id=? AND status='draft'")
        .bind(body, id)
        .run();
    }
    return redirect("/review");
  }

  // 刪除
  if (path === "/review/delete" && method === "POST") {
    const form = await request.formData();
    const id = form.get("id");
    await env.DB.prepare("DELETE FROM posts WHERE id=? AND status='draft'").bind(id).run();
    return redirect("/review");
  }

  // 列表（GET /review 或 /）
  const { results } = await env.DB.prepare(
    "SELECT * FROM posts WHERE status='draft' ORDER BY datetime(scheduled_at) ASC"
  ).all();
  return html(listPage(results || []));
}
