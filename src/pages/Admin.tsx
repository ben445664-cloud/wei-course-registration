import { api } from "@/api";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import ExcelJS from "exceljs";
import { useState } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  Settings, Users, LogOut, ChevronUp, ChevronDown, Save,
  ClipboardList, CheckCircle, XCircle, Clock, CreditCard, Building2,
  CalendarDays, Plus, Pencil, Trash2, ToggleLeft, ToggleRight, Download
} from "lucide-react";

type Tab = "seats" | "orders" | "sessions";

const STATUS_LABEL: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  paid:      { label: "已付款", color: "#16a34a", icon: <CheckCircle size={14} /> },
  pending:   { label: "待付款", color: "#d97706", icon: <Clock size={14} /> },
  failed:    { label: "付款失敗", color: "#dc2626", icon: <XCircle size={14} /> },
  cancelled: { label: "已取消", color: "#6b7280", icon: <XCircle size={14} /> },
};

const METHOD_LABEL: Record<string, { label: string; icon: React.ReactNode }> = {
  credit_card:   { label: "信用卡", icon: <CreditCard size={13} /> },
  bank_transfer: { label: "銀行轉帳", icon: <Building2 size={13} /> },
};

export default function Admin() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>("seats");
  const [adminUnlocked, setAdminUnlocked] = useState(() => sessionStorage.getItem("admin_unlocked") === "1");
  const [pwInput, setPwInput] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwLoading, setPwLoading] = useState(false);

  const verifyPasswordMutation = useMutation({
    mutationFn: (data: { password: string }) => api.verifyPassword(data.password),
    onSuccess: () => {
      sessionStorage.setItem("admin_password", pwInput);
      sessionStorage.setItem("admin_unlocked", "1");
      setAdminUnlocked(true);
      setPwError("");
    },
    onError: (e: Error) => {
      setPwError(e.message === "密碼錯誤" ? "密碼錯誤，請再試" : e.message || "驗證失敗");
      setPwLoading(false);
    },
  });

  const handlePwSubmit = () => {
    if (!pwInput.trim()) { setPwError("請輸入密碼"); return; }
    setPwLoading(true);
    setPwError("");
    verifyPasswordMutation.mutate({ password: pwInput });
  };

  const [inputSeats, setInputSeats] = useState<string>("");
  const [filterSessionId, setFilterSessionId] = useState<string>("all");

  const { data: seatsData, refetch: refetchSeats } = useQuery({
    queryKey: ["seats"],
    queryFn: () => api.getSeats(),
  });

  const { data: ordersData, refetch: refetchOrders } = useQuery({
    queryKey: ["orders"],
    queryFn: () => api.listOrders(),
    enabled: adminUnlocked,
    refetchInterval: 30000,
  });

  const { data: sessionsData, refetch: refetchSessions } = useQuery({
    queryKey: ["allSessions"],
    queryFn: () => api.getAllSessions(),
    enabled: adminUnlocked,
  });

  const { data: sessionStats } = useQuery({
    queryKey: ["sessionStats"],
    queryFn: () => api.getSessionStats(),
    enabled: adminUnlocked,
    refetchInterval: 60000,
  });

  const exportExcel = async (orders: typeof ordersData, sessionId: string) => {
    if (!orders || orders.length === 0) { toast.error("目前沒有訂單可以匯出"); return; }
    const filtered = sessionId === "all" ? orders : orders.filter(o => String(o.sessionId) === sessionId);
    if (filtered.length === 0) { toast.error("此場次沒有訂單"); return; }
    const headers = ["姓名", "電話", "Email", "課程場次", "時間", "地點", "付款方式", "金額", "狀態", "報名時間", "付款時間"];
    const rows = filtered.map(o => ([
      o.buyerName,
      o.buyerPhone,
      o.buyerEmail ?? "",
      o.sessionDate ?? o.courseName ?? "",
      o.sessionTime ?? "",
      o.sessionLocation ?? "",
      o.paymentMethod === "credit_card" ? "信用卡" : "銀行轉帳",
      o.amount,
      o.status === "paid" ? "已付款" : o.status === "pending" ? "待付款" : o.status === "failed" ? "付款失敗" : "已取消",
      new Date(o.createdAt).toLocaleString("zh-TW"),
      o.paidAt ? new Date(o.paidAt).toLocaleString("zh-TW") : "",
    ]));
    const sessionLabel = sessionId === "all" ? "全部場次" : (sessionsData?.find(s => String(s.id) === sessionId)?.date ?? sessionId);
    const today = new Date().toLocaleDateString("zh-TW").replace(/\//g, "-");
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(sessionLabel.slice(0, 31));
    const colWidths = [14, 14, 24, 18, 14, 20, 10, 8, 8, 18, 18];
    ws.columns = headers.map((h, i) => ({ header: h, key: `col${i}`, width: colWidths[i] }));
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8F0FE" } };
    rows.forEach(row => ws.addRow(row));
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `報名名單_${sessionLabel}_${today}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`已匹出 ${filtered.length} 筆訂單（Excel）`);
  };

  const exportCSV = (orders: typeof ordersData, sessionId: string) => {
    if (!orders || orders.length === 0) { toast.error("目前沒有訂單可以匯出"); return; }
    const filtered = sessionId === "all" ? orders : orders.filter(o => String(o.sessionId) === sessionId);
    if (filtered.length === 0) { toast.error("此場次沒有訂單"); return; }
    const BOM = "\uFEFF";
    const headers = ["姓名", "電話", "Email", "課程場次", "時間", "付款方式", "金額", "狀態", "報名時間"];
    const rows = filtered.map(o => [
      o.buyerName,
      o.buyerPhone,
      o.buyerEmail ?? "",
      o.sessionDate ?? o.courseName ?? "",
      o.sessionTime ?? "",
      o.paymentMethod === "credit_card" ? "信用卡" : "銀行轉帳",
      String(o.amount),
      o.status === "paid" ? "已付款" : o.status === "pending" ? "待付款" : o.status === "failed" ? "付款失敗" : "已取消",
      new Date(o.createdAt).toLocaleString("zh-TW"),
    ]);
    const csv = BOM + [headers, ...rows].map(r =>
      r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")
    ).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const sessionLabel = sessionId === "all" ? "全部場次" : (sessionsData?.find(s => String(s.id) === sessionId)?.date ?? sessionId);
    const today = new Date().toLocaleDateString("zh-TW").replace(/\//g, "-");
    a.href = url;
    a.download = `報名名單_${sessionLabel}_${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`已匯出 ${filtered.length} 筆訂單`);
  };

  // 場次表單 state
  const [showSessionForm, setShowSessionForm] = useState(false);
  const [editingSession, setEditingSession] = useState<number | null>(null);
  const [sessionForm, setSessionForm] = useState({
    title: "", date: "", time: "", location: "", price: "2980", capacity: "20", note: "", registrationDeadline: ""
  });

  const createSessionMutation = useMutation({
    mutationFn: (data: any) => api.createSession(data),
    onSuccess: () => { toast.success("場次建立成功！"); refetchSessions(); setShowSessionForm(false); resetSessionForm(); },
    onError: (e: Error) => toast.error(e.message || "建立失敗"),
  });

  const updateSessionMutation = useMutation({
    mutationFn: (data: any) => api.updateSession(data),
    onSuccess: () => { toast.success("場次已更新！"); refetchSessions(); setShowSessionForm(false); setEditingSession(null); resetSessionForm(); },
    onError: (e: Error) => toast.error(e.message || "更新失敗"),
  });

  const deleteSessionMutation = useMutation({
    mutationFn: (data: { id: number }) => api.deleteSession(data.id),
    onSuccess: () => { toast.success("場次已刪除"); refetchSessions(); },
    onError: (e: Error) => toast.error(e.message || "刪除失敗"),
  });

  const resetSessionForm = () => setSessionForm({ title: "", date: "", time: "", location: "", price: "2980", capacity: "20", note: "", registrationDeadline: "" });

  const handleSessionSubmit = () => {
    const price = parseInt(sessionForm.price, 10);
    const capacity = parseInt(sessionForm.capacity, 10);
    if (!sessionForm.title || !sessionForm.date || !sessionForm.time || !sessionForm.location) {
      toast.error("請填寫所有必填欄位"); return;
    }
    if (isNaN(price) || isNaN(capacity)) { toast.error("請填寫有效的價格與容量"); return; }
    const deadline = sessionForm.registrationDeadline ? new Date(sessionForm.registrationDeadline) : undefined;
    if (editingSession !== null) {
      updateSessionMutation.mutate({ id: editingSession, title: sessionForm.title, date: sessionForm.date, time: sessionForm.time, location: sessionForm.location, price, capacity, note: sessionForm.note || undefined, registrationDeadline: deadline ?? null });
    } else {
      createSessionMutation.mutate({ title: sessionForm.title, date: sessionForm.date, time: sessionForm.time, location: sessionForm.location, price, capacity, note: sessionForm.note || undefined, registrationDeadline: deadline });
    }
  };

  const handleEditSession = (s: NonNullable<typeof sessionsData>[0]) => {
    setEditingSession(s.id);
    const deadline = s.registrationDeadline ? new Date(s.registrationDeadline).toISOString().slice(0, 16) : "";
    setSessionForm({ title: s.title, date: s.date, time: s.time, location: s.location, price: String(s.price), capacity: String(s.capacity), note: s.note ?? "", registrationDeadline: deadline });
    setShowSessionForm(true);
  };

  const updateSeatsMutation = useMutation({
    mutationFn: (data: { seats: number }) => api.updateSeats(data.seats),
    onSuccess: (data: any) => {
      toast.success(`名額已更新為 ${data.remaining} 個`);
      refetchSeats();
    },
    onError: (err: Error) => toast.error(err.message || "更新失敗，請重試"),
  });

  const [deletingOrderId, setDeletingOrderId] = useState<number | null>(null);
  const [markingPaidId, setMarkingPaidId] = useState<number | null>(null);
  // 更換場次
  const [changingSessionOrderId, setChangingSessionOrderId] = useState<number | null>(null);

  const changeSessionMutation = useMutation({
    mutationFn: (data: { orderId: number; newSessionId: number }) => api.changeSession(data.orderId, data.newSessionId),
    onSuccess: () => { toast.success("場次已更換"); refetchOrders(); setChangingSessionOrderId(null); },
    onError: (e: Error) => toast.error(e.message || "更換失敗"),
  });

  const markPaidMutation = useMutation({
    mutationFn: (data: { id: number }) => api.markPaid(data.id),
    onSuccess: () => { toast.success("訂單已標記為已付款"); refetchOrders(); setMarkingPaidId(null); },
    onError: (e: Error) => toast.error(e.message || "操作失敗"),
  });

  const deleteOrderMutation = useMutation({
    mutationFn: (data: { id: number }) => api.deleteOrder(data.id),
    onSuccess: () => { toast.success("訂單已刪除"); refetchOrders(); setDeletingOrderId(null); },
    onError: (e: Error) => toast.error(e.message || "刪除失敗"),
  });

  const currentSeats = seatsData?.remaining ?? null;

  const handleUpdate = () => {
    const val = parseInt(inputSeats, 10);
    if (isNaN(val) || val < 0 || val > 999) {
      toast.error("請輸入 0–999 之間的整數");
      return;
    }
    updateSeatsMutation.mutate({ seats: val });
    setInputSeats("");
  };

  const handleQuickAdjust = (delta: number) => {
    const base = currentSeats ?? 0;
    const next = Math.max(0, base + delta);
    updateSeatsMutation.mutate({ seats: next });
  };

  // 訂單統計
  const paidCount = ordersData?.filter(o => o.status === "paid").length ?? 0;
  const pendingCount = ordersData?.filter(o => o.status === "pending").length ?? 0;
  const totalRevenue = ordersData?.filter(o => o.status === "paid").reduce((s, o) => s + o.amount, 0) ?? 0;

  const handleLogout = () => {
    sessionStorage.removeItem("admin_password");
    sessionStorage.removeItem("admin_unlocked");
    window.location.href = "/";
  };

  // 密碼保護畫面（在所有其他判斷之前）
  if (!adminUnlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white rounded-3xl shadow-xl p-8 max-w-sm w-full">
          <div className="text-center mb-6">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 text-white font-black text-2xl shadow-lg"
              style={{ background: "linear-gradient(135deg, #1e3a8a, #1e40af)" }}>韋</div>
            <h1 className="text-xl font-black text-gray-900 mb-1">韋大期貨管理後台</h1>
            <p className="text-gray-500 text-sm">請輸入後台密碼</p>
          </div>
          <div className="space-y-3">
            <div className="relative">
              <input
                type="password"
                value={pwInput}
                onChange={e => setPwInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handlePwSubmit()}
                placeholder="後台密碼"
                className="w-full px-4 py-3 border-2 rounded-xl text-sm outline-none transition"
                style={{ borderColor: pwError ? "#dc2626" : "#e5e7eb" }}
                autoComplete="off"
                autoFocus
              />
            </div>
            {pwError && <p className="text-red-600 text-xs px-1">{pwError}</p>}
            <button
              onClick={handlePwSubmit}
              disabled={pwLoading}
              className="w-full py-3 rounded-xl font-bold text-white text-sm transition disabled:opacity-60"
              style={{ background: "linear-gradient(135deg, #1e3a8a, #1e40af)" }}
            >
              {pwLoading ? "驗證中..." : "進入後台"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-black shadow-md"
              style={{ background: "linear-gradient(135deg, #1e3a8a, #1e40af)" }}>韋</div>
            <div>
              <p className="font-black text-sm text-gray-900">管理後台</p>
              <p className="text-xs text-gray-400">韋大期貨</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-gray-500 hover:bg-gray-100 transition">
              <LogOut size={14} />
              <span className="hidden sm:block">登出</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-5">
        {/* 統計卡片 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "剩餘名額", value: currentSeats ?? "—", color: "#1e3a8a", bg: "#f0f4ff" },
            { label: "已付款", value: paidCount, color: "#16a34a", bg: "#f0fdf4" },
            { label: "待確認", value: pendingCount, color: "#d97706", bg: "#fffbeb" },
            { label: "已收款", value: `NT$${totalRevenue.toLocaleString()}`, color: "#7c3aed", bg: "#faf5ff" },
          ].map(({ label, value, color, bg }) => (
            <div key={label} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-xs text-gray-400 mb-1">{label}</p>
              <p className="text-2xl font-black" style={{ color }}>{value}</p>
            </div>
          ))}
        </div>

        {/* 分頁標籤 */}
        <div className="flex gap-2 bg-white rounded-2xl p-1.5 shadow-sm border border-gray-100 w-fit">
          {([
            { key: "seats", label: "名額管理", icon: <Users size={15} /> },
            { key: "orders", label: "訂單管理", icon: <ClipboardList size={15} /> },
            { key: "sessions", label: "場次管理", icon: <CalendarDays size={15} /> },
          ] as { key: Tab; label: string; icon: React.ReactNode }[]).map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition"
              style={activeTab === tab.key
                ? { background: "linear-gradient(135deg, #1e3a8a, #1e40af)", color: "white" }
                : { color: "#6b7280" }}>
              {tab.icon}{tab.label}
            </button>
          ))}
        </div>

        {/* 名額管理 */}
        {activeTab === "seats" && (
          <motion.div key="seats" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-md overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center">
                <Users size={18} className="text-blue-600" />
              </div>
              <div>
                <h2 className="font-black text-gray-900">剩餘名額管理</h2>
                <p className="text-xs text-gray-400">調整後立即在報名頁面生效</p>
              </div>
            </div>
            <div className="px-6 py-6">
              <div className="text-center mb-6 p-6 rounded-2xl bg-gray-50">
                <p className="text-sm text-gray-400 mb-1">目前剩餘名額</p>
                <p className="text-7xl font-black" style={{ color: currentSeats !== null && currentSeats <= 3 ? "#ef4444" : "#1e3a8a" }}>
                  {currentSeats ?? "—"}
                </p>
                {currentSeats === 0 && (
                  <p className="text-red-500 text-sm font-bold mt-2">名額已滿！報名按鈕已自動關閉</p>
                )}
                {currentSeats !== null && currentSeats > 0 && currentSeats <= 3 && (
                  <p className="text-orange-500 text-sm font-bold mt-2">名額即將售罄！</p>
                )}
              </div>
              <div className="mb-5">
                <p className="text-sm font-bold text-gray-700 mb-3">快速調整</p>
                <div className="flex gap-2 flex-wrap">
                  {[-5, -3, -1, +1, +3, +5].map(delta => (
                    <button key={delta} onClick={() => handleQuickAdjust(delta)}
                      disabled={updateSeatsMutation.isPending}
                      className="flex items-center gap-1 px-4 py-2 rounded-xl font-bold text-sm transition disabled:opacity-50"
                      style={{
                        background: delta < 0 ? "#fef2f2" : "#f0f9ff",
                        color: delta < 0 ? "#ef4444" : "#1e3a8a",
                        border: `1px solid ${delta < 0 ? "#fecaca" : "#bfdbfe"}`,
                      }}>
                      {delta < 0 ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                      {delta > 0 ? `+${delta}` : delta}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-bold text-gray-700 mb-3">直接設定數字</p>
                <div className="flex gap-3">
                  <input type="number" min={0} max={999} value={inputSeats}
                    onChange={e => setInputSeats(e.target.value)}
                    placeholder={`目前：${currentSeats ?? "—"}`}
                    className="flex-1 px-4 py-3 rounded-xl border border-gray-200 text-gray-900 font-bold text-lg focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  <button onClick={handleUpdate}
                    disabled={updateSeatsMutation.isPending || !inputSeats}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-white transition disabled:opacity-50"
                    style={{ background: "linear-gradient(135deg, #1e3a8a, #1e40af)" }}>
                    <Save size={16} />儲存
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* 訂單管理 */}
        {activeTab === "orders" && (
          <motion.div key="orders" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-md overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center">
                    <ClipboardList size={18} className="text-purple-600" />
                  </div>
                  <div>
                    <h2 className="font-black text-gray-900">訂單管理</h2>
                    <p className="text-xs text-gray-400">共 {ordersData?.length ?? 0} 筆訂單</p>
                  </div>
                </div>
                <button onClick={() => refetchOrders()}
                  className="text-xs text-blue-600 hover:underline px-3 py-1.5 rounded-lg hover:bg-blue-50 transition">
                  重新整理
                </button>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={filterSessionId}
                  onChange={e => setFilterSessionId(e.target.value)}
                  className="text-sm border border-gray-200 rounded-xl px-3 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-300">
                  <option value="all">全部場次</option>
                  {sessionsData?.map(s => (
                    <option key={s.id} value={String(s.id)}>{s.date} {s.time}</option>
                  ))}
                </select>
                <button onClick={() => exportExcel(ordersData, filterSessionId)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition">
                  <Download size={14} />
                  匯出 Excel
                </button>
                <button onClick={() => exportCSV(ordersData, filterSessionId)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-green-600 text-white text-sm font-bold hover:bg-green-700 transition">
                  <Download size={14} />
                  匯出 CSV
                </button>
              </div>
            </div>

            {(() => {
              const filteredOrders = !ordersData ? [] :
                filterSessionId === "all" ? ordersData :
                ordersData.filter(o => String(o.sessionId) === filterSessionId);
              return !ordersData || filteredOrders.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <ClipboardList size={40} className="mx-auto mb-3 opacity-30" />
                <p className="font-bold">{filterSessionId === "all" ? "尚無訂單" : "此場次尚無訂單"}</p>
                <p className="text-sm mt-1">有人報名後會在這裡顯示</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      {["姓名", "電話", "Email", "課程場次", "付款方式", "金額", "狀態", "報名 / 到期", "操作"].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-bold text-gray-500 whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...filteredOrders].reverse().map((order, i) => {
                      const st = STATUS_LABEL[order.status] ?? STATUS_LABEL.pending;
                      const mt = METHOD_LABEL[order.paymentMethod] ?? METHOD_LABEL.credit_card;
                      return (
                        <tr key={order.id} className={`border-b border-gray-50 hover:bg-gray-50 transition ${i % 2 === 0 ? "" : "bg-gray-50/30"}`}>
                          <td className="px-4 py-3 font-bold text-gray-900 whitespace-nowrap">{order.buyerName}</td>
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{order.buyerPhone}</td>
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap text-xs">{order.buyerEmail ?? "—"}</td>
                          <td className="px-4 py-3 text-xs">
                            {order.sessionDate ? (
                              <div className="text-gray-700">
                                <div className="font-bold whitespace-nowrap">{order.sessionDate}</div>
                                <div className="text-gray-400 whitespace-nowrap">{order.sessionTime}</div>
                              </div>
                            ) : (
                              <span className="text-gray-400">{order.courseName || "—"}</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="flex items-center gap-1 text-gray-600">
                              {mt.icon}{mt.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-bold text-gray-900 whitespace-nowrap">NT${order.amount.toLocaleString()}</td>
                          <td className="px-4 py-3">
                            <span className="flex items-center gap-1 font-bold whitespace-nowrap" style={{ color: st.color }}>
                              {st.icon}{st.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-400 whitespace-nowrap text-xs">
                            <div>{new Date(order.createdAt).toLocaleString("zh-TW", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}</div>
                            {order.status === "pending" && order.expiresAt && (
                              <div className="flex items-center gap-1 mt-1 px-2 py-1 rounded-md bg-orange-50 border border-orange-200">
                                <span className="text-orange-500">⏰</span>
                                <span className="text-orange-600 font-bold">
                                  {new Date(order.expiresAt).toLocaleString("zh-TW", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}
                                </span>
                                <span className="text-orange-400">到期</span>
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1 flex-wrap">
                              {/* 標記已付款按鈕：只對待付款訂單顯示 */}
                              {order.status === "pending" && (
                                markingPaidId === order.id ? (
                                  <div className="flex items-center gap-1">
                                    <button onClick={() => markPaidMutation.mutate({ id: order.id })}
                                      className="px-2 py-1 rounded-lg bg-green-600 text-white text-xs font-bold hover:bg-green-700 transition">
                                      確認已付款
                                    </button>
                                    <button onClick={() => setMarkingPaidId(null)}
                                      className="px-2 py-1 rounded-lg bg-gray-200 text-gray-600 text-xs font-bold hover:bg-gray-300 transition">
                                      取消
                                    </button>
                                  </div>
                                ) : (
                                  <button onClick={() => setMarkingPaidId(order.id)}
                                    className="px-2 py-1 rounded-lg bg-green-50 text-green-600 text-xs font-semibold border border-green-200 hover:bg-green-100 transition"
                                    title="標記為已付款">
                                    標記已付款
                                  </button>
                                )
                              )}
                              {/* 更換場次按鈕 */}
                              {changingSessionOrderId === order.id ? (
                                <div className="flex items-center gap-1 flex-wrap">
                                  <select
                                    defaultValue=""
                                    onChange={e => {
                                      if (e.target.value) {
                                        changeSessionMutation.mutate({ orderId: order.id, newSessionId: Number(e.target.value) });
                                      }
                                    }}
                                    className="px-2 py-1 rounded-lg border border-blue-200 text-xs text-gray-800 bg-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                                  >
                                    <option value="" disabled>選擇場次</option>
                                    {sessionsData?.filter(s => s.id !== order.sessionId).map(s => (
                                      <option key={s.id} value={s.id}>{s.date} {s.time}</option>
                                    ))}
                                  </select>
                                  <button onClick={() => setChangingSessionOrderId(null)}
                                    className="px-2 py-1 rounded-lg bg-gray-200 text-gray-600 text-xs font-bold hover:bg-gray-300 transition">
                                    取消
                                  </button>
                                </div>
                              ) : (
                                <button onClick={() => setChangingSessionOrderId(order.id)}
                                  className="px-2 py-1 rounded-lg bg-blue-50 text-blue-600 text-xs font-semibold border border-blue-200 hover:bg-blue-100 transition"
                                  title="更換場次">
                                  更換場次
                                </button>
                              )}
                              {/* 删除按鈕 */}
                              {deletingOrderId === order.id ? (
                                <div className="flex items-center gap-1">
                                  <button onClick={() => deleteOrderMutation.mutate({ id: order.id })}
                                    className="px-2 py-1 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition">
                                    確認刪除
                                  </button>
                                  <button onClick={() => setDeletingOrderId(null)}
                                    className="px-2 py-1 rounded-lg bg-gray-200 text-gray-600 text-xs font-bold hover:bg-gray-300 transition">
                                    取消
                                  </button>
                                </div>
                              ) : (
                                <button onClick={() => setDeletingOrderId(order.id)}
                                  className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition"
                                  title="刪除訂單">
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
            })()}
          </motion.div>
        )}

        {/* 場次管理 */}
        {activeTab === "sessions" && (
          <motion.div key="sessions" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-md overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-green-100 flex items-center justify-center">
                  <CalendarDays size={18} className="text-green-600" />
                </div>
                <div>
                  <h2 className="font-black text-gray-900">場次管理</h2>
                  <p className="text-xs text-gray-400">新增、編輯、開關場次</p>
                </div>
              </div>
              <button onClick={() => { resetSessionForm(); setEditingSession(null); setShowSessionForm(true); }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm text-white transition"
                style={{ background: "linear-gradient(135deg, #1e3a8a, #1e40af)" }}>
                <Plus size={15} />新增場次
              </button>
            </div>

            {/* 新增/編輯表單 */}
            {showSessionForm && (
              <div className="px-6 py-5 bg-blue-50 border-b border-blue-100">
                <h3 className="font-bold text-gray-900 mb-4">{editingSession !== null ? "編輯場次" : "新增場次"}</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-gray-600 mb-1">場次名稱 *</label>
                    <input value={sessionForm.title} onChange={e => setSessionForm(f => ({ ...f, title: e.target.value }))}
                      placeholder="例：韋大期貨｜高勝率操盤濃縮實體班 2026/3/29"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">日期 *</label>
                    <input type="date" value={sessionForm.date} onChange={e => setSessionForm(f => ({ ...f, date: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">時間 *</label>
                    <input value={sessionForm.time} onChange={e => setSessionForm(f => ({ ...f, time: e.target.value }))}
                      placeholder="例：09:00-12:00"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-gray-600 mb-1">地點 *</label>
                    <input value={sessionForm.location} onChange={e => setSessionForm(f => ({ ...f, location: e.target.value }))}
                      placeholder="例：竹北高鐵站旁（報名後通知詳細地址）"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">價格（元）</label>
                    <input type="number" value={sessionForm.price} onChange={e => setSessionForm(f => ({ ...f, price: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">容量（總名額）</label>
                    <input type="number" value={sessionForm.capacity} onChange={e => setSessionForm(f => ({ ...f, capacity: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </div>
                  {editingSession !== null && (
                    <div>
                      <label className="block text-xs font-bold text-gray-600 mb-1">剩餘名額（自動計算）</label>
                      <div className="w-full px-3 py-2 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-500">
                        自動計算：總名額 − 已付款訂單數
                      </div>
                      <p className="text-xs text-gray-400 mt-1">每筆付款成功後自動更新，不可手動修改</p>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">報名截止日期時間（可選）</label>
                    <input type="datetime-local" value={sessionForm.registrationDeadline}
                      onChange={e => setSessionForm(f => ({ ...f, registrationDeadline: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                    <p className="text-xs text-gray-400 mt-1">到期後前台自動關閉報名（留空則不限截止）</p>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-gray-600 mb-1">額外說明（可選）</label>
                    <input value={sessionForm.note} onChange={e => setSessionForm(f => ({ ...f, note: e.target.value }))}
                      placeholder="例：早鳥優惠 NT$2,480（限 5 名）"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </div>
                </div>
                <div className="flex gap-3 mt-4">
                  <button onClick={() => { setShowSessionForm(false); setEditingSession(null); resetSessionForm(); }}
                    className="flex-1 px-4 py-2 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition bg-white">
                    取消
                  </button>
                  <button onClick={handleSessionSubmit}
                    disabled={createSessionMutation.isPending || updateSessionMutation.isPending}
                    className="flex-1 px-4 py-2 rounded-xl font-bold text-sm text-white transition disabled:opacity-50"
                    style={{ background: "linear-gradient(135deg, #1e3a8a, #1e40af)" }}>
                    {editingSession !== null ? "更新場次" : "建立場次"}
                  </button>
                </div>
              </div>
            )}

            {/* 場次列表 */}
            {!sessionsData || sessionsData.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <CalendarDays size={40} className="mx-auto mb-3 opacity-30" />
                <p className="font-bold">尚無場次</p>
                <p className="text-sm mt-1">點擊「新增場次」開始建立</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {sessionsData.map(s => (
                  <div key={s.id} className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-gray-50 transition">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
                          s.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                        }`}>
                          {s.isActive ? <>開放報名</> : <>已停止</>}
                        </span>
                        <span className={`text-xs font-bold ${
                          s.remaining <= 0 ? "text-red-500" : s.remaining <= 5 ? "text-amber-500" : "text-gray-400"
                        }`}>
                          {s.remaining <= 0 ? "已額滿" : `剩 ${s.remaining}/${s.capacity} 名`}
                        </span>
                      </div>
                      <p className="font-bold text-gray-900 text-sm truncate">{s.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{s.date} · {s.time} · {s.location}</p>
                      {s.note && <p className="text-xs text-amber-600 mt-0.5">{s.note}</p>}
                      <p className="text-xs text-blue-700 font-bold mt-0.5">NT${s.price.toLocaleString()}</p>
                      {s.registrationDeadline && (
                        <p className="text-xs text-orange-500 mt-0.5">截止：{new Date(s.registrationDeadline).toLocaleString("zh-TW")}</p>
                      )}
                      {(() => {
                        const stat = sessionStats?.find(st => st.sessionId === s.id);
                        if (!stat) return null;
                        return (
                          <div className="flex items-center gap-3 mt-2 pt-2 border-t border-gray-100">
                            <span className="text-xs text-green-600 font-bold">已付款 {stat.paidCount} 人</span>
                            <span className="text-xs text-amber-500 font-bold">待付款 {stat.pendingCount} 人</span>
                            <span className="text-xs text-blue-700 font-bold">NT${stat.totalRevenue.toLocaleString()}</span>
                          </div>
                        );
                      })()}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => updateSessionMutation.mutate({ id: s.id, isActive: !s.isActive })}
                        className={`p-2 rounded-lg transition ${
                          s.isActive ? "text-green-600 hover:bg-green-50" : "text-gray-400 hover:bg-gray-100"
                        }`} title={s.isActive ? "點擊停止報名" : "點擊開放報名"}>
                        {s.isActive ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                      </button>
                      <button onClick={() => handleEditSession(s)}
                        className="p-2 rounded-lg text-blue-500 hover:bg-blue-50 transition" title="編輯">
                        <Pencil size={16} />
                      </button>
                      <button onClick={() => {
                        if (confirm(`確定要刪除「${s.title}」？此操作不可復原。`)) {
                          deleteSessionMutation.mutate({ id: s.id });
                        }
                      }} className="p-2 rounded-lg text-red-400 hover:bg-red-50 transition" title="刪除">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* 快速連結 */}
        <div className="bg-white rounded-3xl shadow-md p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center">
              <Settings size={18} className="text-amber-600" />
            </div>
            <h2 className="font-black text-gray-900">快速連結</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <a href="/" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 rounded-2xl border border-gray-100 hover:bg-gray-50 transition">
              <span className="text-2xl">🏠</span>
              <div><p className="font-bold text-gray-900 text-sm">查看銷售頁面</p><p className="text-xs text-gray-400">在新分頁開啟</p></div>
            </a>
            <a href={"https://line.me/R/oaMessage/@futures_lab/" + encodeURIComponent("我要詢問實體課內容")} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 rounded-2xl border border-gray-100 hover:bg-gray-50 transition">
              <span className="text-2xl">💬</span>
              <div><p className="font-bold text-gray-900 text-sm">LINE 官方帳號</p><p className="text-xs text-gray-400">@futures_lab</p></div>
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
