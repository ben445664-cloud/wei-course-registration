import type { Handler, HandlerEvent } from "@netlify/functions";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

// ── Supabase client (service role for admin ops) ──
const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// ── Environment ──
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const ECPAY_MERCHANT_ID = process.env.ECPAY_MERCHANT_ID || "";
const ECPAY_HASH_KEY = process.env.ECPAY_HASH_KEY || "";
const ECPAY_HASH_IV = process.env.ECPAY_HASH_IV || "";
const IS_PRODUCTION = process.env.ECPAY_IS_PRODUCTION === "true";
const SITE_URL = process.env.SITE_URL || "";

const ECPAY_API_URL = IS_PRODUCTION
  ? "https://payment.ecpay.com.tw/Cashier/AioCheckOut/V5"
  : "https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5";

// ── Helpers ──
function json(data: any, status = 200) {
  return {
    statusCode: status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, x-admin-password",
    },
    body: JSON.stringify(data),
  };
}

function error(message: string, status = 400) {
  return json({ error: true, message }, status);
}

function verifyAdmin(event: HandlerEvent): boolean {
  const pw = event.headers["x-admin-password"] || "";
  return pw === ADMIN_PASSWORD && ADMIN_PASSWORD !== "";
}

// ── ECPay CheckMacValue ──
function computeCheckMacValue(params: Record<string, string>): string {
  const sortedKeys = Object.keys(params).sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase())
  );
  let raw = `HashKey=${ECPAY_HASH_KEY}`;
  for (const key of sortedKeys) {
    raw += `&${key}=${params[key]}`;
  }
  raw += `&HashIV=${ECPAY_HASH_IV}`;
  raw = encodeURIComponent(raw)
    .replace(/%20/g, "+").replace(/%21/g, "!").replace(/%28/g, "(")
    .replace(/%29/g, ")").replace(/%2A/g, "*").replace(/%2D/g, "-")
    .replace(/%2E/g, ".").replace(/%5F/g, "_")
    .toLowerCase();
  return crypto.createHash("sha256").update(raw).digest("hex").toUpperCase();
}

function verifyEcpayCallback(body: Record<string, string>): boolean {
  const { CheckMacValue, ...rest } = body;
  if (!CheckMacValue) return false;
  return computeCheckMacValue(rest) === CheckMacValue;
}

function formatEcpayDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const h = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  const s = String(date.getSeconds()).padStart(2, "0");
  return `${y}/${m}/${d} ${h}:${min}:${s}`;
}

// Order number generator
function generateOrderNo(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let suffix = "";
  for (let i = 0; i < 5; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
  return `WF${Date.now()}${suffix}`;
}

// ── Sync session remaining ──
async function syncSessionRemaining(sessionId: number) {
  // Count paid + pending orders for this session
  const { count: occupiedCount } = await supabase
    .from("orders")
    .select("*", { count: "exact", head: true })
    .eq("session_id", sessionId)
    .in("status", ["paid", "pending"]);

  const { data: session } = await supabase
    .from("course_sessions")
    .select("capacity")
    .eq("id", sessionId)
    .single();

  if (session) {
    const remaining = Math.max(0, session.capacity - (occupiedCount || 0));
    await supabase
      .from("course_sessions")
      .update({ remaining })
      .eq("id", sessionId);
  }
}

// ── Route Handler ──
const handler: Handler = async (event) => {
  // CORS preflight
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, x-admin-password",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
      body: "",
    };
  }

  // Parse path - Netlify passes original path in event.path
  // /api/ecpay-callback → /ecpay-callback
  // /api/ecpay-atm-callback → /ecpay-atm-callback
  const rawPath = event.path || "";
  const path = rawPath.replace(/^\/.netlify\/functions\/api/, "").replace(/^\/api/, "");

  if (path === "/ecpay-callback" && event.httpMethod === "POST") {
    return handleEcpayCallback(event);
  }
  if (path === "/ecpay-atm-callback" && event.httpMethod === "POST") {
    return handleEcpayATMCallback(event);
  }

  if (event.httpMethod !== "POST") {
    return error("Method not allowed", 405);
  }

  let body: any;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return error("Invalid JSON");
  }

  const { action, ...data } = body;

  try {
    switch (action) {
      // ── Public ──
      case "verify-password":
        return handleVerifyPassword(data);
      case "get-seats":
        return handleGetSeats();
      case "get-active-sessions":
        return handleGetActiveSessions();
      case "get-order-status":
        return handleGetOrderStatus(data);
      case "create-credit-card-order":
        return handleCreateCreditCardOrder(data);
      case "create-atm-order":
        return handleCreateATMOrder(data);
      case "create-bank-transfer-order":
        return handleCreateBankTransferOrder(data);

      // ── Admin ──
      case "update-seats":
        if (!verifyAdmin(event)) return error("未授權", 401);
        return handleUpdateSeats(data);
      case "list-orders":
        if (!verifyAdmin(event)) return error("未授權", 401);
        return handleListOrders();
      case "delete-order":
        if (!verifyAdmin(event)) return error("未授權", 401);
        return handleDeleteOrder(data);
      case "mark-paid":
        if (!verifyAdmin(event)) return error("未授權", 401);
        return handleMarkPaid(data);
      case "change-session":
        if (!verifyAdmin(event)) return error("未授權", 401);
        return handleChangeSession(data);
      case "get-all-sessions":
        if (!verifyAdmin(event)) return error("未授權", 401);
        return handleGetAllSessions();
      case "create-session":
        if (!verifyAdmin(event)) return error("未授權", 401);
        return handleCreateSession(data);
      case "update-session":
        if (!verifyAdmin(event)) return error("未授權", 401);
        return handleUpdateSession(data);
      case "delete-session":
        if (!verifyAdmin(event)) return error("未授權", 401);
        return handleDeleteSession(data);
      case "get-session-stats":
        if (!verifyAdmin(event)) return error("未授權", 401);
        return handleGetSessionStats();

      default:
        return error(`Unknown action: ${action}`);
    }
  } catch (err: any) {
    console.error("API Error:", err);
    return error(err.message || "Internal server error", 500);
  }
};

// ────────────────────────────────
// Handler Implementations
// ────────────────────────────────

async function handleVerifyPassword(data: any) {
  if (!ADMIN_PASSWORD) return error("後台密碼未設定", 500);
  if (data.password !== ADMIN_PASSWORD) return error("密碼錯誤", 401);
  return json({ success: true });
}

async function handleGetSeats() {
  const { data } = await supabase
    .from("course_settings")
    .select("value")
    .eq("key", "remainingSeats")
    .single();
  return json({ remaining: data ? parseInt(data.value, 10) : 8 });
}

async function handleUpdateSeats(data: any) {
  const seats = Math.max(0, Math.min(999, parseInt(data.seats, 10)));
  await supabase
    .from("course_settings")
    .upsert({ key: "remainingSeats", value: String(seats) }, { onConflict: "key" });
  return json({ success: true, remaining: seats });
}

async function handleGetActiveSessions() {
  const now = new Date().toISOString();
  const { data: sessions } = await supabase
    .from("course_sessions")
    .select("*")
    .eq("is_active", true)
    .order("date");

  // Filter out sessions past deadline
  const filtered = (sessions || []).filter(
    (s: any) => !s.registration_deadline || s.registration_deadline > now
  );
  return json(filtered);
}

async function handleGetAllSessions() {
  const { data } = await supabase
    .from("course_sessions")
    .select("*")
    .order("date");
  return json(data || []);
}

async function handleCreateSession(data: any) {
  const { data: session, error: err } = await supabase
    .from("course_sessions")
    .insert({
      title: data.title,
      date: data.date,
      time: data.time,
      location: data.location,
      price: data.price || 2980,
      capacity: data.capacity || 20,
      remaining: data.capacity || 20,
      is_active: data.isActive ?? true,
      note: data.note || null,
      registration_deadline: data.registrationDeadline || null,
    })
    .select()
    .single();
  if (err) return error(err.message, 500);
  return json(session);
}

async function handleUpdateSession(data: any) {
  const { id, ...updates } = data;
  const mapped: any = {};
  if (updates.title !== undefined) mapped.title = updates.title;
  if (updates.date !== undefined) mapped.date = updates.date;
  if (updates.time !== undefined) mapped.time = updates.time;
  if (updates.location !== undefined) mapped.location = updates.location;
  if (updates.price !== undefined) mapped.price = updates.price;
  if (updates.capacity !== undefined) mapped.capacity = updates.capacity;
  if (updates.isActive !== undefined) mapped.is_active = updates.isActive;
  if (updates.note !== undefined) mapped.note = updates.note || null;
  if (updates.registrationDeadline !== undefined) mapped.registration_deadline = updates.registrationDeadline || null;

  await supabase.from("course_sessions").update(mapped).eq("id", id);
  // Sync remaining after capacity change
  await syncSessionRemaining(id);
  return json({ success: true });
}

async function handleDeleteSession(data: any) {
  await supabase.from("course_sessions").delete().eq("id", data.id);
  return json({ success: true });
}

async function handleGetSessionStats() {
  const { data: sessions } = await supabase.from("course_sessions").select("*").order("date");
  const { data: allOrders } = await supabase.from("orders").select("*");

  const stats = (sessions || []).map((session: any) => {
    const sessionOrders = (allOrders || []).filter((o: any) => o.session_id === session.id);
    const paidCount = sessionOrders.filter((o: any) => o.status === "paid").length;
    const pendingCount = sessionOrders.filter((o: any) => o.status === "pending").length;
    const totalRevenue = sessionOrders
      .filter((o: any) => o.status === "paid")
      .reduce((sum: number, o: any) => sum + o.amount, 0);
    return { sessionId: session.id, paidCount, pendingCount, totalRevenue };
  });

  // Sync remaining for all sessions
  for (const session of sessions || []) {
    const stat = stats.find((s: any) => s.sessionId === session.id);
    if (stat) {
      const newRemaining = Math.max(0, session.capacity - stat.paidCount - stat.pendingCount);
      if (newRemaining !== session.remaining) {
        await supabase.from("course_sessions").update({ remaining: newRemaining }).eq("id", session.id);
      }
    }
  }

  return json(stats);
}

async function handleListOrders() {
  const { data: orders } = await supabase
    .from("orders")
    .select(`
      *,
      course_sessions (date, time, location)
    `)
    .order("created_at", { ascending: true });

  const mapped = (orders || []).map((o: any) => ({
    id: o.id,
    orderNo: o.order_no,
    buyerName: o.buyer_name,
    buyerPhone: o.buyer_phone,
    buyerEmail: o.buyer_email,
    amount: o.amount,
    paymentMethod: o.payment_method,
    status: o.status,
    sessionId: o.session_id,
    courseName: o.course_name,
    sessionDate: o.course_sessions?.date ?? null,
    sessionTime: o.course_sessions?.time ?? null,
    sessionLocation: o.course_sessions?.location ?? null,
    createdAt: o.created_at,
    paidAt: o.paid_at,
    expiresAt: o.expires_at ?? null,
  }));

  return json(mapped);
}

async function handleDeleteOrder(data: any) {
  // Get order first to sync session
  const { data: order } = await supabase.from("orders").select("session_id").eq("id", data.id).single();
  await supabase.from("orders").delete().eq("id", data.id);
  if (order?.session_id) await syncSessionRemaining(order.session_id);
  return json({ success: true });
}

async function handleMarkPaid(data: any) {
  await supabase
    .from("orders")
    .update({ status: "paid", paid_at: new Date().toISOString(), expires_at: null })
    .eq("id", data.id);

  const { data: order } = await supabase.from("orders").select("session_id").eq("id", data.id).single();
  if (order?.session_id) await syncSessionRemaining(order.session_id);
  return json({ success: true });
}

async function handleChangeSession(data: any) {
  const { data: newSession } = await supabase
    .from("course_sessions")
    .select("title")
    .eq("id", data.newSessionId)
    .single();
  if (!newSession) return error("場次不存在", 404);

  // Get old session id
  const { data: order } = await supabase.from("orders").select("session_id").eq("id", data.orderId).single();
  const oldSessionId = order?.session_id;

  await supabase
    .from("orders")
    .update({ session_id: data.newSessionId, course_name: newSession.title })
    .eq("id", data.orderId);

  if (oldSessionId) await syncSessionRemaining(oldSessionId);
  await syncSessionRemaining(data.newSessionId);
  return json({ success: true });
}

async function handleGetOrderStatus(data: any) {
  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("order_no", data.orderNo)
    .single();

  if (!order) return json(null);

  if (data.emailSuffix) {
    const actualSuffix = order.buyer_email.slice(-4).toLowerCase();
    if (actualSuffix !== data.emailSuffix.toLowerCase()) return json(null);
  }

  return json({
    orderNo: order.order_no,
    status: order.status,
    courseName: order.course_name,
    amount: order.amount,
    paymentMethod: order.payment_method,
    paidAt: order.paid_at,
    atmBankCode: order.atm_bank_code,
    atmAccount: order.atm_account,
    atmExpireDate: order.atm_expire_date,
  });
}

// ── Order Creation ──

async function handleCreateCreditCardOrder(data: any) {
  const orderNo = generateOrderNo();
  let courseName = "韋大期貨｜高勝率操盤濃縮實體班";
  let amount = 2980;

  if (data.sessionId) {
    const { data: session } = await supabase
      .from("course_sessions")
      .select("*")
      .eq("id", data.sessionId)
      .single();
    if (!session || !session.is_active || session.remaining <= 0) {
      return error("該場次已額滿或停止報名");
    }
    courseName = session.title;
    amount = session.price;
  }

  // Save to pending_registrations (not orders - don't occupy capacity)
  const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  await supabase.from("pending_registrations").insert({
    order_no: orderNo,
    buyer_name: data.buyerName,
    buyer_phone: data.buyerPhone,
    buyer_email: data.buyerEmail,
    course_name: courseName,
    session_id: data.sessionId || null,
    amount,
    expires_at: expiresAt,
  });

  // Generate ECPay form
  const returnUrl = `${SITE_URL}/api/ecpay-callback`;
  const clientBackUrl = `${SITE_URL}/thank-you`;
  const now = new Date();

  const fields: Record<string, string> = {
    MerchantID: ECPAY_MERCHANT_ID,
    MerchantTradeNo: orderNo,
    MerchantTradeDate: formatEcpayDate(now),
    PaymentType: "aio",
    TotalAmount: String(amount),
    TradeDesc: "韋大期貨高勝率操盤濃縮實體班",
    ItemName: courseName,
    ReturnURL: returnUrl,
    ChoosePayment: "Credit",
    ClientBackURL: clientBackUrl,
    ItemURL: clientBackUrl,
    Remark: "",
    ChooseSubPayment: "",
    OrderResultURL: clientBackUrl,
    NeedExtraPaidInfo: "N",
    DeviceSource: "",
    IgnorePayment: "",
    PlatformID: "",
    InvoiceMark: "N",
    CustomField1: "",
    CustomField2: "",
    CustomField3: "",
    CustomField4: "",
    EncryptType: "1",
  };
  fields.CheckMacValue = computeCheckMacValue(fields);

  return json({
    orderNo,
    ecpayForm: { actionUrl: ECPAY_API_URL, fields },
  });
}

async function handleCreateATMOrder(data: any) {
  const orderNo = generateOrderNo();
  let courseName = "韋大期貨｜高勝率操盤濃縮實體班";
  let amount = 2980;

  if (data.sessionId) {
    const { data: session } = await supabase
      .from("course_sessions")
      .select("*")
      .eq("id", data.sessionId)
      .single();
    if (!session || !session.is_active || session.remaining <= 0) {
      return error("該場次已額滿或停止報名");
    }
    courseName = session.title;
    amount = session.price;
  }

  // ATM creates actual order (occupies capacity)
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 1);
  expiresAt.setHours(23, 59, 0, 0);

  await supabase.from("orders").insert({
    order_no: orderNo,
    buyer_name: data.buyerName,
    buyer_phone: data.buyerPhone,
    buyer_email: data.buyerEmail,
    course_name: courseName,
    session_id: data.sessionId || null,
    amount,
    payment_method: "atm",
    status: "pending",
    expires_at: expiresAt.toISOString(),
  });

  if (data.sessionId) await syncSessionRemaining(data.sessionId);

  // Generate ATM form
  const returnUrl = `${SITE_URL}/api/ecpay-atm-callback`;
  const clientBackUrl = `${SITE_URL}/thank-you?orderNo=${orderNo}&method=atm`;
  const now = new Date();

  const fields: Record<string, string> = {
    MerchantID: ECPAY_MERCHANT_ID,
    MerchantTradeNo: orderNo,
    MerchantTradeDate: formatEcpayDate(now),
    PaymentType: "aio",
    TotalAmount: String(amount),
    TradeDesc: "韋大期貨高勝率操盤濃縮實體班",
    ItemName: courseName,
    ReturnURL: returnUrl,
    ChoosePayment: "ATM",
    ClientBackURL: clientBackUrl,
    OrderResultURL: clientBackUrl,
    NeedExtraPaidInfo: "Y",
    ExpireDate: "1",
    EncryptType: "1",
  };
  fields.CheckMacValue = computeCheckMacValue(fields);

  return json({ orderNo, actionUrl: ECPAY_API_URL, fields });
}

async function handleCreateBankTransferOrder(data: any) {
  const orderNo = generateOrderNo();
  let courseName = "韋大期貨｜高勝率操盤濃縮實體班";
  let amount = 2980;

  if (data.sessionId) {
    const { data: session } = await supabase
      .from("course_sessions")
      .select("*")
      .eq("id", data.sessionId)
      .single();
    if (!session || !session.is_active || session.remaining <= 0) {
      return error("該場次已額滿或停止報名");
    }
    courseName = session.title;
    amount = session.price;
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 1);
  expiresAt.setHours(23, 59, 0, 0);

  await supabase.from("orders").insert({
    order_no: orderNo,
    buyer_name: data.buyerName,
    buyer_phone: data.buyerPhone,
    buyer_email: data.buyerEmail,
    course_name: courseName,
    session_id: data.sessionId || null,
    amount,
    payment_method: "bank_transfer",
    status: "pending",
    expires_at: expiresAt.toISOString(),
  });

  return json({
    orderNo,
    bankInfo: {
      bankCode: "007",
      bankName: "第一銀行",
      accountNo: "31310072595",
      accountName: "玩新教育有限公司",
      amount,
    },
  });
}

// ── ECPay Callbacks ──

async function handleEcpayCallback(event: HandlerEvent) {
  // Parse form-urlencoded body (handle base64 encoding)
  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body || "", "base64").toString("utf-8")
    : (event.body || "");
  const params = new URLSearchParams(rawBody);
  const body: Record<string, string> = {};
  params.forEach((v, k) => { body[k] = v; });

  const { MerchantTradeNo, TradeNo, RtnCode } = body;
  if (!MerchantTradeNo) return { statusCode: 200, body: "0|Error" };

  if (!verifyEcpayCallback(body)) {
    console.error("[ECPay] CheckMacValue verification failed", MerchantTradeNo);
    return { statusCode: 200, body: "0|CheckMacValue Error" };
  }

  const rawData = JSON.stringify(body);

  if (RtnCode === "1") {
    // Payment success - consume pending registration and create real order
    const { data: reg } = await supabase
      .from("pending_registrations")
      .select("*")
      .eq("order_no", MerchantTradeNo)
      .single();

    if (reg) {
      // Delete pending registration
      await supabase.from("pending_registrations").delete().eq("order_no", MerchantTradeNo);

      // Create paid order
      await supabase.from("orders").insert({
        order_no: MerchantTradeNo,
        buyer_name: reg.buyer_name,
        buyer_phone: reg.buyer_phone,
        buyer_email: reg.buyer_email,
        course_name: reg.course_name,
        session_id: reg.session_id,
        amount: reg.amount,
        payment_method: "credit_card",
        status: "paid",
        ecpay_trade_no: TradeNo || "",
        ecpay_raw_data: rawData,
        paid_at: new Date().toISOString(),
        expires_at: null,
      });

      if (reg.session_id) await syncSessionRemaining(reg.session_id);
      console.log(`[ECPay] Credit card paid: ${MerchantTradeNo}`);
    } else {
      // Fallback: mark existing order as paid
      const { data: existing } = await supabase
        .from("orders")
        .select("*")
        .eq("order_no", MerchantTradeNo)
        .single();
      if (existing) {
        await supabase
          .from("orders")
          .update({
            status: "paid",
            ecpay_trade_no: TradeNo || "",
            ecpay_raw_data: rawData,
            paid_at: new Date().toISOString(),
            expires_at: null,
          })
          .eq("order_no", MerchantTradeNo)
          .in("status", ["pending", "failed"]);
        if (existing.session_id) await syncSessionRemaining(existing.session_id);
      }
    }
  } else {
    // Payment failed
    await supabase
      .from("orders")
      .update({ status: "failed", ecpay_raw_data: rawData })
      .eq("order_no", MerchantTradeNo);
    await supabase.from("pending_registrations").delete().eq("order_no", MerchantTradeNo);
  }

  return { statusCode: 200, body: "1|OK" };
}

async function handleEcpayATMCallback(event: HandlerEvent) {
  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body || "", "base64").toString("utf-8")
    : (event.body || "");
  const params = new URLSearchParams(rawBody);
  const body: Record<string, string> = {};
  params.forEach((v, k) => { body[k] = v; });

  const { MerchantTradeNo, TradeNo, RtnCode, BankCode, vAccount, ExpireDate } = body;
  if (!MerchantTradeNo) return { statusCode: 200, body: "0|Error" };

  if (!verifyEcpayCallback(body)) {
    return { statusCode: 200, body: "0|CheckMacValue Error" };
  }

  const rawData = JSON.stringify(body);

  // Phase 1: Virtual account info (RtnCode=2)
  if (RtnCode === "2" && BankCode && vAccount) {
    await supabase
      .from("orders")
      .update({
        atm_bank_code: BankCode,
        atm_account: vAccount,
        atm_expire_date: ExpireDate || "",
        ecpay_raw_data: rawData,
      })
      .eq("order_no", MerchantTradeNo);
    return { statusCode: 200, body: "1|OK" };
  }

  // Phase 2: Payment confirmed (RtnCode=1)
  if (RtnCode === "1") {
    await supabase
      .from("orders")
      .update({
        status: "paid",
        ecpay_trade_no: TradeNo || "",
        ecpay_raw_data: rawData,
        paid_at: new Date().toISOString(),
        expires_at: null,
      })
      .eq("order_no", MerchantTradeNo)
      .in("status", ["pending", "failed"]);

    const { data: order } = await supabase
      .from("orders")
      .select("session_id")
      .eq("order_no", MerchantTradeNo)
      .single();
    if (order?.session_id) await syncSessionRemaining(order.session_id);
  } else {
    await supabase
      .from("orders")
      .update({ status: "failed", ecpay_raw_data: rawData })
      .eq("order_no", MerchantTradeNo);
  }

  return { statusCode: 200, body: "1|OK" };
}

export { handler };
