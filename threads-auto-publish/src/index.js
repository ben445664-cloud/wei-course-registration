// 韋大 Threads 自動發文系統 — Worker 進入點
// - scheduled(): 兩個 cron（每 15 分鐘發文、每週 refresh token）
// - fetch():     審稿頁 /review + 健康檢查

import { publishToThreads, refreshAccessToken } from "./threads.js";
import { handleReview } from "./review.js";

// 每 15 分鐘：撈出到點且已核准的貼文，逐篇發布。
// 防重送靠 status='publishing' 這個鎖；失敗標 failed，不自動重試。
async function runPublishCron(env) {
  // 用 datetime() 正規化時區後再比較：
  // scheduled_at 帶 +08:00，datetime('now') 是 UTC，SQLite 會把兩邊都轉成 UTC，
  // 避免字串直接比較時因時區位移而誤判到點與否。
  const due = await env.DB.prepare(
    `SELECT * FROM posts
     WHERE status='approved' AND datetime(scheduled_at) <= datetime('now')
     ORDER BY datetime(scheduled_at) LIMIT 10`
  ).all();

  const results = [];
  for (const post of due.results) {
    // 先鎖 publishing（且確認仍是 approved，避免兩個 cron 重疊時重送）
    const lock = await env.DB.prepare(
      "UPDATE posts SET status='publishing' WHERE id=? AND status='approved'"
    )
      .bind(post.id)
      .run();
    if (!lock.meta || lock.meta.changes === 0) continue; // 已被別的執行緒處理

    try {
      const threadsId = await publishToThreads(post.body, env);
      await env.DB.prepare(
        "UPDATE posts SET status='published', threads_post_id=?, published_at=?, error_msg=NULL WHERE id=?"
      )
        .bind(threadsId, new Date().toISOString(), post.id)
        .run();
      results.push({ id: post.id, ok: true, threadsId });
    } catch (e) {
      await env.DB.prepare("UPDATE posts SET status='failed', error_msg=? WHERE id=?")
        .bind(String(e && e.message ? e.message : e), post.id)
        .run();
      results.push({ id: post.id, ok: false, error: String(e) });
    }
  }
  return results;
}

export default {
  async scheduled(event, env, ctx) {
    // weekly token refresh（"0 0 * * 0"）vs 每 15 分鐘發文
    if (event.cron === "0 0 * * 0") {
      ctx.waitUntil(
        refreshAccessToken(env)
          .then((r) => console.log("token refreshed, expiresIn=", r.expiresIn))
          .catch((e) => console.error("token refresh error:", String(e)))
      );
      return;
    }
    ctx.waitUntil(
      runPublishCron(env)
        .then((r) => console.log("publish cron:", JSON.stringify(r)))
        .catch((e) => console.error("publish cron error:", String(e)))
    );
  },

  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/" || url.pathname === "/review" || url.pathname.startsWith("/review/")) {
      return handleReview(request, env, url);
    }

    // 健康檢查
    if (url.pathname === "/healthz") {
      return new Response("ok", { headers: { "Content-Type": "text/plain" } });
    }

    return new Response("Not found", { status: 404 });
  },
};
