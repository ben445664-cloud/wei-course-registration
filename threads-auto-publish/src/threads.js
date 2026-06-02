// Threads Graph API 串接 + 長效 token 管理
// 文件依據規格書第七節。

const BASE = "https://graph.threads.net/v1.0";
const ROOT = "https://graph.threads.net";

const TOKEN_KEY = "threads_access_token";

// 從 D1 config 取出目前有效 token；若 config 還沒有，
// 就用 env.THREADS_ACCESS_TOKEN 當初始值並寫回 D1（之後由 refresh 接手）。
export async function getValidToken(env) {
  const row = await env.DB.prepare("SELECT value FROM config WHERE key=?")
    .bind(TOKEN_KEY)
    .first();
  if (row && row.value) return row.value;

  const initial = env.THREADS_ACCESS_TOKEN;
  if (!initial) {
    throw new Error("找不到 Threads access token：D1 config 為空且未設定 THREADS_ACCESS_TOKEN secret");
  }
  await storeToken(env, initial);
  return initial;
}

// 覆寫存放在 D1 的 token（UPSERT）
export async function storeToken(env, token) {
  await env.DB.prepare(
    `INSERT INTO config (key, value, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`
  )
    .bind(TOKEN_KEY, token)
    .run();
}

// Threads 長效 token 每 60 天到期，weekly cron 呼叫這支自動續期。
// GET /refresh_access_token?grant_type=th_refresh_token&access_token={token}
export async function refreshAccessToken(env) {
  const current = await getValidToken(env);
  const url = `${ROOT}/refresh_access_token?grant_type=th_refresh_token&access_token=${encodeURIComponent(
    current
  )}`;
  const res = await fetch(url, { method: "GET" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(`token refresh 失敗：${res.status} ${JSON.stringify(data)}`);
  }
  await storeToken(env, data.access_token);
  return { expiresIn: data.expires_in };
}

// 純文字發文（兩步驟：建立 container -> publish）
export async function publishToThreads(text, env) {
  const userId = env.THREADS_USER_ID;
  if (!userId) throw new Error("缺少 THREADS_USER_ID");
  const token = await getValidToken(env);

  // Step 1: 建立 container
  const createRes = await fetch(`${BASE}/${userId}/threads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      media_type: "TEXT",
      text,
      access_token: token,
    }),
  });
  const createData = await createRes.json().catch(() => ({}));
  if (!createRes.ok || !createData.id) {
    throw new Error(`建立 container 失敗：${createRes.status} ${JSON.stringify(createData)}`);
  }
  const creationId = createData.id;

  // Step 2: publish
  const pubRes = await fetch(`${BASE}/${userId}/threads_publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      creation_id: creationId,
      access_token: token,
    }),
  });
  const pubData = await pubRes.json().catch(() => ({}));
  if (!pubRes.ok || !pubData.id) {
    throw new Error(`publish 失敗：${pubRes.status} ${JSON.stringify(pubData)}`);
  }
  return pubData.id;
}
