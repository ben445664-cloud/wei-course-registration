import { api } from "@/api";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle } from "lucide-react";
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle,
  ChevronDown,
  Clock,
  CreditCard,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Star,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";

const COURSE_NAME = "韋大期貨｜高勝率操盤濃縮實體班";
const COURSE_DATE = "2026年3月29日（六）";
// 課程開始時間：2026/3/29 09:00 台灣時間
const COURSE_TARGET_DATE = new Date("2026-03-29T09:00:00+08:00");

/** 倒數計時 hook */
function useCountdown(target: Date) {
  const calc = () => {
    const diff = target.getTime() - Date.now();
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return { days, hours, minutes, seconds, expired: false };
  };
  const [countdown, setCountdown] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setCountdown(calc()), 1000);
    return () => clearInterval(id);
  }, []);
  return countdown;
}
const COURSE_TIME = "早上 9:00 – 12:00";
const COURSE_LOCATION = "全台各地開課（報名後通知詳細地址）";
const COURSE_PRICE = 2980;
const LINE_ID = "@futures_lab";
// LINE oaMessage 正確格式：路徑方式傳遞訊息，不使用 query string
const LINE_URL = "https://line.me/R/oaMessage/@futures_lab/" + encodeURIComponent("我要詢問實體課內容");
// 動態取得 LINE URL（點擊時呼叫，確保不受 fbclid 等追蹤參數影響）
const getLINEUrl = () => "https://line.me/R/oaMessage/@futures_lab/" + encodeURIComponent("我要詢問實體課內容");
const TEACHER_PHOTO = "https://d2xsxph8kpxj0f.cloudfront.net/310519663184705004/Br8SEaa4BWWSk3QLjeCE6i/teacher-wei_eca2e0da.jpg";
const TEACHER_PHOTO2 = "https://files.manuscdn.com/user_upload_by_module/session_file/310519663184705004/wxXPPZpGvMQeoKEx.PNG";

/** 滾動深度追蹤 hook：記錄訪客滾動到頁面的 25%/50%/75%/100% 並儲存至 sessionStorage */
function useScrollDepthTracking() {
  useEffect(() => {
    const milestones = [25, 50, 75, 100];
    const reached = new Set<number>();

    const getScrollPercent = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return 0;
      return Math.round((scrollTop / docHeight) * 100);
    };

    const saveToStorage = (percent: number) => {
      try {
        const key = `scroll_depth_${new Date().toISOString().slice(0, 10)}`;
        const existing = JSON.parse(sessionStorage.getItem(key) || '{"max":0,"milestones":[]}');
        if (percent > existing.max) existing.max = percent;
        if (!existing.milestones.includes(percent)) existing.milestones.push(percent);
        sessionStorage.setItem(key, JSON.stringify(existing));
      } catch {}
    };

    const handleScroll = () => {
      const pct = getScrollPercent();
      for (const m of milestones) {
        if (pct >= m && !reached.has(m)) {
          reached.add(m);
          saveToStorage(m);
          // 對接 Google Analytics / gtag
          if (typeof window !== 'undefined' && (window as any).gtag) {
            (window as any).gtag('event', 'scroll_depth', {
              event_category: 'engagement',
              event_label: `${m}%`,
              value: m,
            });
          }
          console.log(`[滾動追蹤] 已滾動至 ${m}%`);
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
}

const TESTIMONIALS = [
  { name: "王先生", role: "一般上班族", city: "台北", content: "以前一直不知道怎麼在有限時間內開始交易。韋大的課程讓我理解期貨的期望值本質，現在有了一套清晰的 SOP，下單不再心慌。" },
  { name: "李先生", role: "傳統市場攤商", city: "台中", content: "韋大教的三大公式非常實用，完全不需要複雜指標。現在我連收攤休息時都能用邏輯控管風險，真的很有收穫。" },
  { name: "黃女士", role: "全職家庭主婦", city: "高雄", content: "以前覺得期貨像賭博，不敢碰。韋大的教學讓我在帶小孩之餘也能用數理邏輯學習，原來獲利是可以被系統化複製的。" },
  { name: "陳先生", role: "軟體工程師", city: "新竹", content: "韋大老師將盤勢拆解成期望值公式，這是我看過最科學的教學。現在我不再憑感覺進場，而是看數據是否符合我的 SOP。" },
  { name: "吳大哥", role: "退休人員", city: "桃園", content: "韋大的課程強調風險控管大於一切，不求暴利但求穩健。老師親自答疑非常細心，讓我很放心在這裡學習。" },
  { name: "張老闆", role: "餐飲業者", city: "宜蘭", content: "參加課程後，才發現掌握「策略本質」有多重要。三大公式簡潔有力，現在我已經能獨立判斷進出場點位。" },
  { name: "劉先生", role: "業務主管", city: "台北", content: "跟單兩年，虧了十幾萬。買過三個線上課程，還是看不懂自己哪裡出問題。上完韋大的課才知道，原來我從來沒有「進場邏輯」，只有「跟單行為」。現在每筆進場我都能說出具體的數學依據，不再靠別人。" },
];

const COURSE_CONTENTS = [
  { icon: "📊", title: "高勝率 SOP 建立", desc: "從零建立可重複執行的交易標準作業程序，告別憑感覺下單" },
  { icon: "🛡️", title: "風控與資金管理", desc: "學習如何設定停損、計算部位大小，保護本金才能長期獲利" },
  { icon: "📈", title: "期望值思維", desc: "用數學老師的角度解析交易，讓每筆進場都有邏輯依據" },
  { icon: "🎯", title: "實戰進出場判斷", desc: "現場示範真實盤面分析，學習如何判斷關鍵支撐壓力" },
  { icon: "💡", title: "常見虧損陷阱", desc: "揭露散戶最常犯的錯誤，讓你少走 5 年彎路" },
  { icon: "🤝", title: "課後 LINE 群支援", desc: "加入學員社群，持續獲得老師的盤後分析與問題解答" },
];

const PAIN_POINTS = [
  { icon: "😰", title: "情緒干擾決策", desc: "看對不敢衝，看錯不忍砍。情緒波動導致決策失誤，最終虧損累累。" },
  { icon: "🎲", title: "缺乏標準 SOP", desc: "每次進場理由都不同，無法重複獲利。沒有 SOP，就沒有一致性。" },
  { icon: "📉", title: "槓桿使用誤區", desc: "懂賺錢，但不懂如何「不賠大錢」。風險管理才是交易的第一課。" },
];

type OrderResult = {
  orderNo: string;
  ecpayForm?: { actionUrl: string; fields: Record<string, string> };
  bankInfo?: { bankCode: string; bankName: string; accountNo: string; accountName: string; amount: number };
  atmInfo?: { actionUrl: string; fields: Record<string, string> };
};

function BuyForm({ paymentType, sessionId, onSuccess, onCancel }: {
  paymentType: "credit_card" | "bank_transfer";
  sessionId?: number;
  onSuccess: (data: OrderResult) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({ name: "", phone: "", email: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const creditMutation = useMutation({
    mutationFn: (data: { buyerName: string; buyerPhone: string; buyerEmail: string; origin: string; sessionId?: number }) =>
      api.createCreditCardOrder(data),
  });
  const bankMutation = useMutation({
    mutationFn: (data: { buyerName: string; buyerPhone: string; buyerEmail: string; sessionId?: number }) =>
      api.createBankTransferOrder(data),
  });
  const atmMutation = useMutation({
    mutationFn: (data: { buyerName: string; buyerPhone: string; buyerEmail: string; sessionId?: number; origin: string }) =>
      api.createATMOrder(data),
  });

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "請填寫姓名";
    if (!/^09\d{8}$/.test(form.phone.trim())) e.phone = "請填寫有效手機號碼（09xxxxxxxx）";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = "請填寫有效 Email";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    if (paymentType === "credit_card") {
      const result = await creditMutation.mutateAsync({
        buyerName: form.name.trim(),
        buyerPhone: form.phone.trim(),
        buyerEmail: form.email.trim(),
        origin: window.location.origin,
        sessionId: sessionId,
      });
      onSuccess({ orderNo: result.orderNo, ecpayForm: result.ecpayForm });
    } else {
      const result = await atmMutation.mutateAsync({
        buyerName: form.name.trim(),
        buyerPhone: form.phone.trim(),
        buyerEmail: form.email.trim(),
        sessionId: sessionId,
        origin: window.location.origin,
      });
      onSuccess({ orderNo: result.orderNo, atmInfo: { actionUrl: result.actionUrl, fields: result.fields } });
    }
  };

  const isLoading = creditMutation.isPending || bankMutation.isPending || atmMutation.isPending;
  const hasError = creditMutation.isError || bankMutation.isError || atmMutation.isError;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">姓名 *</label>
        <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
          placeholder="請輸入真實姓名"
          className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800 bg-white" />
        {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">手機號碼 *</label>
        <input type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
          placeholder="09xxxxxxxx"
          className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800 bg-white" />
        {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">電子信箱 *</label>
        <input
          type="email"
          value={form.email}
          onChange={e => {
            setForm(f => ({ ...f, email: e.target.value }));
            if (errors.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.target.value.trim())) {
              setErrors(prev => { const n = { ...prev }; delete n.email; return n; });
            }
          }}
          onBlur={e => {
            if (e.target.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.target.value.trim())) {
              setErrors(prev => ({ ...prev, email: "請填寫有效 Email（例：name@gmail.com）" }));
            }
          }}
          placeholder="example@email.com"
          className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 text-gray-800 bg-white transition ${
            errors.email
              ? "border-red-400 focus:ring-red-300"
              : form.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
              ? "border-green-400 focus:ring-green-300"
              : "border-gray-200 focus:ring-blue-500"
          }`}
        />
        {errors.email && <p className="text-red-500 text-xs mt-1 flex items-center gap-1">⚠️ {errors.email}</p>}
        {!errors.email && form.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) && (
          <p className="text-green-600 text-xs mt-1 flex items-center gap-1">✅ Email 格式正確</p>
        )}
      </div>
      {hasError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-600 text-sm">
          發生錯誤，請稍後再試或加 LINE 聯繫客服。
        </div>
      )}
      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel}
          className="flex-1 px-6 py-3 rounded-xl border border-gray-200 text-gray-600 font-semibold hover:bg-gray-50 transition bg-white">
          返回
        </button>
        <button type="submit" disabled={isLoading}
          className="flex-1 btn-primary text-base py-3 disabled:opacity-60">
          {isLoading ? "處理中..." : paymentType === "credit_card" ? "前往刷卡" : "確認報名"}
        </button>
      </div>
    </form>
  );
}

type ModalStep = "session_select" | "choose" | "credit_form" | "bank_form" | "credit_redirect" | "bank_info";

function SessionSelector({ onSelect, onClose }: { onSelect: (sessionId: number | null) => void; onClose: () => void }) {
  const { data: sessions, isLoading } = useQuery({
    queryKey: ['activeSessions'],
    queryFn: () => api.getActiveSessions(),
  });

  if (isLoading) return (
    <div className="py-12 text-center text-gray-400">
      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
      載入場次中...
    </div>
  );

  if (!sessions || sessions.length === 0) {
    return (
      <div className="py-8 text-center">
        <AlertCircle className="mx-auto mb-3 text-amber-500" size={40} />
        <p className="text-gray-700 font-bold mb-1">目前沒有開放報名的場次</p>
        <p className="text-gray-500 text-sm mb-4">請加 LINE 詢問最新開課資訊</p>
        <a href={LINE_URL} target="_blank" rel="noopener noreferrer"
          className="btn-line inline-flex items-center gap-2 px-6 py-3 rounded-xl">
          <MessageCircle size={18} /> 加 LINE 詢問
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-gray-600 text-sm mb-4">請選擇您要報名的場次：</p>
      {sessions.map(s => {
        const isFull = s.remaining <= 0;
        return (
          <button key={s.id} onClick={() => !isFull && onSelect(s.id)} disabled={isFull}
            className={`w-full text-left p-4 rounded-2xl border-2 transition ${
              isFull
                ? "border-gray-100 bg-gray-50 opacity-60 cursor-not-allowed"
                : "border-gray-100 hover:border-blue-400 hover:bg-blue-50 cursor-pointer bg-white"
            }`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <p className="font-bold text-gray-900 text-sm">{s.title}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5">
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <Calendar size={12} /> {s.date}
                  </span>
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <Clock size={12} /> {s.time}
                  </span>
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <MapPin size={12} /> {s.location}
                  </span>
                </div>
                {s.note && <p className="text-xs text-amber-600 mt-1">{s.note}</p>}
              </div>
              <div className="text-right shrink-0">
                <p className="font-black text-blue-700">NT${s.price.toLocaleString()}</p>
                <p className={`text-xs mt-0.5 font-semibold ${
                  isFull ? "text-red-500" : s.remaining <= 5 ? "text-amber-500" : "text-green-600"
                }`}>
                  {isFull ? "已額滿" : `剩 ${s.remaining} 名`}
                </p>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function PaymentModal({ onClose }: { onClose: () => void }) {
  const { data: sessions } = useQuery({
    queryKey: ['activeSessions'],
    queryFn: () => api.getActiveSessions(),
  });
  const hasSessions = sessions && sessions.length > 0;
  const initialStep: ModalStep = "session_select";
  const [step, setStep] = useState<ModalStep>(initialStep);
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [orderResult, setOrderResult] = useState<OrderResult | null>(null);

  const handleSessionSelect = (sessionId: number | null) => {
    setSelectedSessionId(sessionId);
    setStep("choose");
  };

  const handleFormSuccess = (data: OrderResult) => {
    setOrderResult(data);
    if (data.ecpayForm) {
      setStep("credit_redirect");
      setTimeout(() => {
        const form = document.getElementById("ecpay-form") as HTMLFormElement;
        if (form) form.submit();
      }, 1500);
    } else {
      setStep("bank_info");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white rounded-t-3xl px-6 pt-6 pb-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-black text-gray-900">立即報名</h3>
              <p className="text-sm text-gray-500 mt-0.5">{COURSE_NAME}</p>
            </div>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 transition text-gray-400">
              <X size={20} />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-3xl font-black" style={{ color: "#1e3a8a" }}>NT$ {COURSE_PRICE.toLocaleString()}</span>
            <span className="text-gray-400 text-sm">/ 單次課程</span>
          </div>
        </div>

        <div className="px-6 py-5">
          {step === "session_select" && (
            <SessionSelector onSelect={handleSessionSelect} onClose={onClose} />
          )}

          {step === "choose" && (
            <div className="space-y-4">
              {selectedSessionId && sessions && (
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-xl border border-blue-100 mb-2">
                  <div>
                    <p className="text-xs text-blue-600 font-semibold">已選場次</p>
                    <p className="text-sm font-bold text-gray-900">{sessions.find(s => s.id === selectedSessionId)?.title}</p>
                    <p className="text-xs text-gray-500">{sessions.find(s => s.id === selectedSessionId)?.date} {sessions.find(s => s.id === selectedSessionId)?.time}</p>
                  </div>
                  <button onClick={() => setStep("session_select")} className="text-xs text-blue-500 hover:text-blue-700 font-semibold underline">更改</button>
                </div>
              )}
              <p className="text-gray-600 text-sm mb-4">請選擇您偏好的付款方式：</p>
              <button onClick={() => setStep("credit_form")}
                className="w-full flex items-center gap-4 p-5 rounded-2xl border-2 border-gray-100 hover:border-blue-400 hover:bg-blue-50 transition group bg-white">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center group-hover:bg-blue-200 transition">
                  <CreditCard className="text-blue-600" size={24} />
                </div>
                <div className="text-left">
                  <p className="font-bold text-gray-900">信用卡刷卡</p>
                  <p className="text-sm text-gray-500">透過綠界金流安全付款，即時確認</p>
                </div>
                <ChevronDown className="ml-auto text-gray-400 -rotate-90" size={20} />
              </button>
              <button onClick={() => setStep("bank_form")}
                className="w-full flex items-center gap-4 p-5 rounded-2xl border-2 border-gray-100 hover:border-green-400 hover:bg-green-50 transition group bg-white">
                <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center group-hover:bg-green-200 transition">
                  <TrendingUp className="text-green-600" size={24} />
                </div>
                <div className="text-left">
                  <p className="font-bold text-gray-900">銀行轉帳</p>
                  <p className="text-sm text-gray-500">ATM 或網路銀行轉帳，轉帳後請告知</p>
                </div>
                <ChevronDown className="ml-auto text-gray-400 -rotate-90" size={20} />
              </button>
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-100">
                <p className="text-xs text-amber-700 flex items-start gap-2">
                  <span className="text-base">🔒</span>
                  <span>所有付款均透過安全加密通道處理，您的個人資料受到完整保護。</span>
                </p>
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-amber-200">
                  <span className="text-base">🛡️</span>
                  <p className="text-xs font-black" style={{ color: "#92400e" }}>
                    當日不滿意，無條件全額退費——零風險報名
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === "credit_form" && (
            <div>
              <div className="flex items-center gap-2 mb-5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                  <CreditCard className="text-blue-600" size={16} />
                </div>
                <span className="font-bold text-gray-800">信用卡付款資料</span>
              </div>
              <BuyForm paymentType="credit_card" sessionId={selectedSessionId ?? undefined} onSuccess={handleFormSuccess} onCancel={() => setStep("choose")} />
            </div>
          )}

          {step === "bank_form" && (
            <div>
              <div className="flex items-center gap-2 mb-5">
                <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                  <TrendingUp className="text-green-600" size={16} />
                </div>
                <span className="font-bold text-gray-800">銀行轉帳報名資料</span>
              </div>
              <BuyForm paymentType="bank_transfer" sessionId={selectedSessionId ?? undefined} onSuccess={handleFormSuccess} onCancel={() => setStep("choose")} />
            </div>
          )}

          {step === "credit_redirect" && orderResult?.ecpayForm && (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4">
                <CreditCard className="text-blue-600" size={32} />
              </div>
              <h4 className="text-xl font-bold text-gray-900 mb-2">正在跳轉至付款頁面...</h4>
              <p className="text-gray-500 text-sm mb-1">訂單編號：{orderResult.orderNo}</p>
              <p className="text-gray-400 text-xs">請稍候，即將自動跳轉至綠界金流付款頁面</p>
              <form id="ecpay-form" method="POST" action={orderResult.ecpayForm.actionUrl} className="hidden">
                {Object.entries(orderResult.ecpayForm.fields).map(([key, value]) => (
                  <input key={key} type="hidden" name={key} value={value} />
                ))}
              </form>
            </div>
          )}

          {step === "bank_info" && orderResult?.atmInfo && (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="text-green-600" size={32} />
              </div>
              <h4 className="text-xl font-bold text-gray-900 mb-2">正在跳轉至綠界取得虛擬帳號...</h4>
              <p className="text-gray-500 text-sm mb-1">訂單編號：{orderResult.orderNo}</p>
              <p className="text-gray-400 text-xs mb-2">請稍候，將自動跳轉至綠界取得您的專屬虛擬帳號</p>
              <p className="text-xs text-red-500 font-semibold mb-4">⚠️ 虛擬帳號有效期至隔天 23:59，請務必在期限內完成轉帳</p>
              <form
                method="POST"
                action={orderResult.atmInfo.actionUrl}
                ref={el => { if (el) { setTimeout(() => el.submit(), 800); } }}
              >
                {Object.entries(orderResult.atmInfo.fields).map(([k, v]) => (
                  <input key={k} type="hidden" name={k} value={v} />
                ))}
                <button type="submit" className="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition">
                  前往綠界取得虛擬帳號
                </button>
              </form>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

/** Lightbox 燈箱元件 */
function Lightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
        style={{ background: "rgba(0,0,0,0.92)" }}
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.85, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
          className="relative max-w-5xl w-full"
          onClick={(e) => e.stopPropagation()}
        >
          <img src={src} alt={alt} className="w-full h-auto rounded-2xl shadow-2xl" style={{ maxHeight: "90vh", objectFit: "contain" }} />
          <button
            onClick={onClose}
            className="absolute -top-4 -right-4 w-10 h-10 rounded-full flex items-center justify-center shadow-lg"
            style={{ background: "#d4af37", color: "#0f172a" }}
          >
            <X size={20} />
          </button>
          <p className="text-center text-gray-400 text-sm mt-3">{alt} · 點擊空白處或按 ESC 關閉</p>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);
  const { data: seatsData } = useQuery({
    queryKey: ['seats'],
    queryFn: () => api.getSeats(),
    refetchInterval: 30000,
  });
  const remainingSeats = seatsData?.remaining ?? null;
  const { data: activeSessions } = useQuery({
    queryKey: ['activeSessions'],
    queryFn: () => api.getActiveSessions(),
    refetchInterval: 60000,
  });
  // 取最近一場開放報名的場次作為首頁顯示依據
  const nextSession = activeSessions && activeSessions.length > 0 ? activeSessions[0] : null;
  // 場次日期用於倒數：如果有場次就用場次日期，否則用預設常數
  const countdownTarget = nextSession
    ? new Date(nextSession.date + "T09:00:00+08:00")
    : COURSE_TARGET_DATE;
  const countdown = useCountdown(countdownTarget);
  const isSoldOut = remainingSeats !== null && remainingSeats <= 0;
  useScrollDepthTracking();

  const scrollTo = (id: string) => {
    // 手機版選單展開時會增加 header 高度，必須先關閉選單再捕動
    const doScroll = () => {
      const el = document.getElementById(id);
      if (!el) return;
      // 動態讀取所有 sticky 元素的總高度
      const stickyEls = document.querySelectorAll<HTMLElement>('[class*="sticky"]');
      let stickyHeight = 0;
      stickyEls.forEach(el => {
        const style = window.getComputedStyle(el);
        if (style.position === 'sticky' || style.position === 'fixed') {
          stickyHeight += el.getBoundingClientRect().height;
        }
      });
      const offset = stickyHeight + 16; // 加 16px 額外間距
      const top = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: "smooth" });
    };

    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
      // 等選單動畫關閉完成（300ms）再捕動
      setTimeout(doScroll, 350);
    } else {
      doScroll();
    }
  };

  const openLine = () => window.open(getLINEUrl(), "_blank");

  return (
    <div className="min-h-screen bg-white text-gray-900">

      {/* ══ 名額提示横幅 ══ */}
      {remainingSeats !== null && remainingSeats > 0 && (
        <div className="sticky top-0 z-50 text-center py-2 text-sm font-bold"
          style={{
            background: remainingSeats <= 5
              ? "linear-gradient(90deg, #dc2626, #ef4444)"
              : "linear-gradient(90deg, #1e3a8a, #1e40af)",
            color: "white",
          }}>
          {remainingSeats <= 5
            ? `🔥 名額即將售罄！僅剩最後 ${remainingSeats} 個名額 — 立即報名保位`
            : `📌 本次小班制，目前尚剩 ${remainingSeats} 個名額 — 報名即享當日不滿意無條件退費`
          }
        </div>
      )}
      {remainingSeats === 0 && (
        <div className="sticky top-0 z-50 text-center py-2 text-sm font-bold"
          style={{ background: "#6b7280", color: "white" }}>
          ⚠️ 本期名額已滿，加 LINE 候補候下期開課通知
        </div>
      )}

      {/* ══ HEADER ══ */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-gray-100 shadow-sm">
        <div className="container flex items-center justify-between py-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-lg shadow-md"
              style={{ background: "linear-gradient(135deg, #1e3a8a, #1e40af)" }}>韋</div>
            <div>
              <p className="font-black text-base leading-tight" style={{ color: "#1e3a8a" }}>韋大期貨</p>
              <p className="text-xs text-gray-400 leading-tight">期貨實驗室</p>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            {[["about", "關於課程"], ["content", "課程內容"], ["testimonials", "學員見證"], ["pricing", "立即報名"]].map(([id, label]) => (
              <button key={id} onClick={() => scrollTo(id)} className="text-gray-600 hover:text-blue-700 font-medium transition text-sm">{label}</button>
            ))}
            <button onClick={openLine} className="btn-line text-sm px-5 py-2.5 rounded-xl">
              <MessageCircle size={16} />加 LINE 詢問
            </button>
          </nav>
          <button className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-white border-t border-gray-100 px-4 pb-4">
              <div className="space-y-1 pt-3">
                {[["about", "關於課程"], ["content", "課程內容"], ["testimonials", "學員見證"], ["pricing", "立即報名"]].map(([id, label]) => (
                  <button key={id} onClick={() => scrollTo(id)} className="w-full text-left px-4 py-3 rounded-xl text-gray-700 hover:bg-gray-50 font-medium transition">{label}</button>
                ))}
                <button onClick={openLine} className="btn-line w-full mt-2 text-sm py-3 rounded-xl">
                  <MessageCircle size={16} />加 LINE 詢問
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ══ 實際獲利展示區塊 ══ */}
      <section id="proof" className="py-16 relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #0f172a 100%)" }}>
        {/* 裝飾光暈 */}
        <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full opacity-10 blur-3xl"
          style={{ background: "radial-gradient(circle, #d4af37 0%, transparent 70%)" }} />
        <div className="absolute bottom-0 right-1/4 w-64 h-64 rounded-full opacity-10 blur-3xl"
          style={{ background: "radial-gradient(circle, #d4af37 0%, transparent 70%)" }} />
        <div className="container relative z-10">
          {/* 標題 */}
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}
            className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-4 text-sm font-bold"
              style={{ background: "rgba(212,175,55,0.15)", border: "1px solid rgba(212,175,55,0.4)", color: "#d4af37" }}>
              📊 真實帳戶截圖，絕非號稱
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-white mb-3">
              用 SOP 系統化交易，你也能賺到這些錢
            </h2>
            <p className="text-gray-400 text-lg">3 個月內、實際帳戶、已完成獲利記錄</p>
            <div className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-full" style={{ background: "rgba(212,175,55,0.15)", border: "1px solid rgba(212,175,55,0.4)" }}>
              <span style={{ color: "#d4af37" }}>💰</span>
              <span className="text-sm font-bold" style={{ color: "#d4af37" }}>只需 20 萬本金，小台指即可操作</span>
            </div>
          </motion.div>

          {/* 3 組獲利卡片 */}
          <div className="grid md:grid-cols-3 gap-6 mb-10">
            {/* 組 1：2025/11/21 單日 +9萬 */}
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0 }}
              className="rounded-2xl overflow-hidden"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(212,175,55,0.3)" }}>
              <div className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: "rgba(212,175,55,0.2)", color: "#d4af37" }}>2025/11/21</span>
                  <span className="text-xs text-gray-400">單日操作</span>
                </div>
                {/* 上方：詳細平倉記錄整張顯示 */}
                <div className="relative group cursor-zoom-in mb-3" onClick={() => setLightboxImage({ src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663184705004/Br8SEaa4BWWSk3QLjeCE6i/profit1_detail_new_4c057397.jpg", alt: "2025/11/21 詳細平倉記錄" })}>
                  <img src="https://d2xsxph8kpxj0f.cloudfront.net/310519663184705004/Br8SEaa4BWWSk3QLjeCE6i/profit1_detail_new_4c057397.jpg"
                    alt="詳細平倉記錄" className="w-full rounded-xl object-cover transition-transform duration-200 group-hover:scale-[1.02]" style={{ height: "220px" }} />
                  <div className="absolute bottom-0 left-0 right-0 rounded-b-xl py-1 text-center"
                    style={{ background: "rgba(0,0,0,0.6)" }}>
                    <span className="text-white text-xs font-bold">詳細平倉記錄 🔍 點擊放大</span>
                  </div>
                </div>
                {/* 下方：金額 + 損益小計並排 */}
                <div className="flex gap-3 items-center">
                  <div className="text-center" style={{ width: "38%" }}>
                    <p className="text-gray-400 text-xs mb-0.5">平倉損益</p>
                    <p className="text-3xl font-black" style={{ color: "#22c55e" }}>+9萬</p>
                    <p className="text-gray-300 text-xs">NT$ 93,200</p>
                  </div>
                  <div className="relative group cursor-zoom-in flex-1" onClick={() => setLightboxImage({ src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663184705004/Br8SEaa4BWWSk3QLjeCE6i/profit1_summary_new_617da599.jpg", alt: "2025/11/21 損益小計" })}>
                    <img src="https://d2xsxph8kpxj0f.cloudfront.net/310519663184705004/Br8SEaa4BWWSk3QLjeCE6i/profit1_summary_new_617da599.jpg"
                      alt="損益小計" className="w-full rounded-xl object-cover transition-transform duration-200 group-hover:scale-[1.02]" style={{ height: "120px" }} />
                    <div className="absolute bottom-0 left-0 right-0 rounded-b-xl py-1 text-center"
                      style={{ background: "rgba(0,0,0,0.6)" }}>
                      <span className="text-white text-xs font-bold">損益小計 🔍</span>
                    </div>
                  </div>
                </div>
                {/* 白話說明 */}
                <div className="mt-3 pt-3" style={{ borderTop: "1px solid rgba(212,175,55,0.2)" }}>
                  <p className="text-center text-xs font-bold" style={{ color: "#d4af37" }}>小台指 ／ 2口 ／ 進場 2 次 ／ 單日獲利 NT$93,200</p>
                </div>
              </div>
            </motion.div>

            {/* 組 2：2025/12/15-16 兩日 +6萬 */}
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.15 }}
              className="rounded-2xl overflow-hidden relative"
              style={{ background: "rgba(255,255,255,0.08)", border: "2px solid rgba(212,175,55,0.6)" }}>
              <div className="absolute top-0 left-0 right-0 h-1" style={{ background: "linear-gradient(90deg, #d4af37, #f0d060, #d4af37)" }} />
              <div className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: "rgba(212,175,55,0.3)", color: "#f0d060" }}>2025/12/15-16</span>
                  <span className="text-xs text-gray-400">兩日操作</span>
                </div>
                {/* 上方：詳細平倉記錄整張顯示 */}
                <div className="relative group cursor-zoom-in mb-3" onClick={() => setLightboxImage({ src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663184705004/Br8SEaa4BWWSk3QLjeCE6i/profit2_detail_new_e379c6ab.jpg", alt: "2025/12/15-16 詳細平倉記錄" })}>
                  <img src="https://d2xsxph8kpxj0f.cloudfront.net/310519663184705004/Br8SEaa4BWWSk3QLjeCE6i/profit2_detail_new_e379c6ab.jpg"
                    alt="詳細平倉記錄" className="w-full rounded-xl object-cover transition-transform duration-200 group-hover:scale-[1.02]" style={{ height: "220px" }} />
                  <div className="absolute bottom-0 left-0 right-0 rounded-b-xl py-1 text-center"
                    style={{ background: "rgba(0,0,0,0.6)" }}>
                    <span className="text-white text-xs font-bold">詳細平倉記錄 🔍 點擊放大</span>
                  </div>
                </div>
                {/* 下方：金額 + 損益小計並排 */}
                <div className="flex gap-3 items-center">
                  <div className="text-center" style={{ width: "38%" }}>
                    <p className="text-gray-400 text-xs mb-0.5">平倉損益</p>
                    <p className="text-3xl font-black" style={{ color: "#22c55e" }}>+6萬</p>
                    <p className="text-gray-300 text-xs">NT$ 63,850</p>
                  </div>
                  <div className="relative group cursor-zoom-in flex-1" onClick={() => setLightboxImage({ src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663184705004/Br8SEaa4BWWSk3QLjeCE6i/profit2_summary_new_e2687bed.jpg", alt: "2025/12/15-16 損益小計" })}>
                    <img src="https://d2xsxph8kpxj0f.cloudfront.net/310519663184705004/Br8SEaa4BWWSk3QLjeCE6i/profit2_summary_new_e2687bed.jpg"
                      alt="損益小計" className="w-full rounded-xl object-cover transition-transform duration-200 group-hover:scale-[1.02]" style={{ height: "120px" }} />
                    <div className="absolute bottom-0 left-0 right-0 rounded-b-xl py-1 text-center"
                      style={{ background: "rgba(0,0,0,0.6)" }}>
                      <span className="text-white text-xs font-bold">損益小計 🔍</span>
                    </div>
                  </div>
                </div>
                {/* 白話說明 */}
                <div className="mt-3 pt-3" style={{ borderTop: "1px solid rgba(212,175,55,0.3)" }}>
                  <p className="text-center text-xs font-bold" style={{ color: "#f0d060" }}>小台指 ／ 2口 ／ 進場 4 次 ／ 兩日獲利 NT$63,850</p>
                </div>
              </div>
            </motion.div>

            {/* 組 3：2025/12/17-19 三日 +8萬 */}
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.3 }}
              className="rounded-2xl overflow-hidden"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(212,175,55,0.3)" }}>
              <div className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: "rgba(212,175,55,0.2)", color: "#d4af37" }}>2025/12/17-19</span>
                  <span className="text-xs text-gray-400">三日操作</span>
                </div>
                {/* 上方：詳細平倉記錄整張顯示 */}
                <div className="relative group cursor-zoom-in mb-3" onClick={() => setLightboxImage({ src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663184705004/Br8SEaa4BWWSk3QLjeCE6i/profit3_detail_new_3515279c.jpg", alt: "2025/12/17-19 詳細平倉記錄" })}>
                  <img src="https://d2xsxph8kpxj0f.cloudfront.net/310519663184705004/Br8SEaa4BWWSk3QLjeCE6i/profit3_detail_new_3515279c.jpg"
                    alt="詳細平倉記錄" className="w-full rounded-xl object-cover transition-transform duration-200 group-hover:scale-[1.02]" style={{ height: "220px" }} />
                  <div className="absolute bottom-0 left-0 right-0 rounded-b-xl py-1 text-center"
                    style={{ background: "rgba(0,0,0,0.6)" }}>
                    <span className="text-white text-xs font-bold">詳細平倉記錄 🔍 點擊放大</span>
                  </div>
                </div>
                {/* 下方：金額 + 損益小計並排 */}
                <div className="flex gap-3 items-center">
                  <div className="text-center" style={{ width: "38%" }}>
                    <p className="text-gray-400 text-xs mb-0.5">平倉損益</p>
                    <p className="text-3xl font-black" style={{ color: "#22c55e" }}>+8萬</p>
                    <p className="text-gray-300 text-xs">NT$ 84,700</p>
                  </div>
                  <div className="relative group cursor-zoom-in flex-1" onClick={() => setLightboxImage({ src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663184705004/Br8SEaa4BWWSk3QLjeCE6i/profit3_summary_new_4d92437e.jpg", alt: "2025/12/17-19 損益小計" })}>
                    <img src="https://d2xsxph8kpxj0f.cloudfront.net/310519663184705004/Br8SEaa4BWWSk3QLjeCE6i/profit3_summary_new_4d92437e.jpg"
                      alt="損益小計" className="w-full rounded-xl object-cover transition-transform duration-200 group-hover:scale-[1.02]" style={{ height: "120px" }} />
                    <div className="absolute bottom-0 left-0 right-0 rounded-b-xl py-1 text-center"
                      style={{ background: "rgba(0,0,0,0.6)" }}>
                      <span className="text-white text-xs font-bold">損益小計 🔍</span>
                    </div>
                  </div>
                </div>
                {/* 白話說明 */}
                <div className="mt-3 pt-3" style={{ borderTop: "1px solid rgba(212,175,55,0.2)" }}>
                  <p className="text-center text-xs font-bold" style={{ color: "#d4af37" }}>小台指 ／ 2口 ／ 進場 5 次 ／ 三日獲利 NT$84,700</p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* 總計橫幅 + CTA */}
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.4 }}
            className="rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6"
            style={{ background: "rgba(212,175,55,0.1)", border: "1px solid rgba(212,175,55,0.4)" }}>
            <div className="text-center">
              <p className="text-white text-lg font-bold mb-1">學會這套 SOP，只需</p>
              <p className="text-5xl font-black" style={{ color: "#d4af37" }}>NT$ 2,980</p>
              <p className="text-gray-400 text-sm mt-1">當日不滿意，無條件全額退費</p>
            </div>
            <button onClick={() => { document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' }); }}
              className="btn-gold text-lg px-10 py-4 rounded-xl whitespace-nowrap">
              我也要學→立即報名
            </button>
          </motion.div>
        </div>
      </section>

      {/* ══ 共鳴鉤：跟單失敗痛點 ══ */}
      <section className="py-16 bg-white">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }} transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto">
            <div className="rounded-3xl p-8 md:p-12 relative overflow-hidden"
              style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)" }}>
              {/* 裝飾光暈 */}
              <div className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-10 blur-3xl pointer-events-none"
                style={{ background: "#d4af37" }} />
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-6">
                  <span className="text-3xl">🪞</span>
                  <span className="text-sm font-bold tracking-widest uppercase"
                    style={{ color: "#d4af37" }}>這堂課為你而設計</span>
                </div>
                <p className="text-2xl md:text-3xl font-black text-white leading-snug mb-6">
                  你跟過單、虧過錢、買過課程，<br />
                  <span style={{ color: "#f0d060" }}>還是不知道自己哪裡出問題。</span>
                </p>
                <div className="space-y-3 mb-8">
                  {[
                    "跟著老師進場，他賺你虧，但你不知道差在哪裡",
                    "看了一堆技術分析，進場那一刻腦袋還是一片空白",
                    "停損設了，卻每次都在最低點被掃掉，然後反彈",
                  ].map((text) => (
                    <div key={text} className="flex items-start gap-3">
                      <span className="mt-1 flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold"
                        style={{ background: "rgba(212,175,55,0.2)", color: "#d4af37", border: "1px solid rgba(212,175,55,0.4)" }}>✓</span>
                      <p className="text-gray-300 leading-relaxed">{text}</p>
                    </div>
                  ))}
                </div>
                <p className="text-lg text-white font-semibold mb-8 leading-relaxed"
                  style={{ borderLeft: "3px solid #d4af37", paddingLeft: "1rem" }}>
                  問題從來都不是你不夠努力。<br />
                  而是沒有人教你用<strong style={{ color: "#f0d060" }}>數學邏輯</strong>建立自己的交易 SOP。
                </p>
                <a href="#pricing"
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl font-black text-lg transition-all hover:scale-105"
                  style={{ background: "linear-gradient(135deg, #d4af37, #f0d060)", color: "#0f172a" }}>
                  我要解決這個問題 →
                </a>
              <p className="mt-3 text-center text-sm font-bold" style={{ color: "#d4af37" }}>
                🛡️ 當日不滿意，無條件全額退費
              </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ══ 痛點診斷 ══ */}
      <section className="py-20 bg-gray-50">
        <div className="container">
          <h2 className="section-title">為什麼學了這麼多技術指標，最後還是賠錢？</h2>
          <p className="section-subtitle">三個常見的交易陷阱，正在悄悄吞噬你的血汗錢</p>
          <div className="grid md:grid-cols-3 gap-6">
            {PAIN_POINTS.map((p, i) => (
              <motion.div key={p.title} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.15 }} className="card-light text-center">
                <div className="text-5xl mb-4">{p.icon}</div>
                <h3 className="text-xl font-bold mb-3" style={{ color: "#1e3a8a" }}>{p.title}</h3>
                <p className="text-gray-600 leading-relaxed">{p.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ 創辦人故事 ══ */}
      <section id="about" className="py-20 bg-white">
        <div className="container">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
              className="flex justify-center">
              <div className="relative inline-block">
                <img src={TEACHER_PHOTO2} alt="韋大老師 - 現任數學老師，期貨交易教學專家"
                  className="w-80 h-80 rounded-3xl shadow-xl object-cover" />
              </div>
            </motion.div>
            <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              <span className="tag-navy mb-4 inline-block">關於韋大老師</span>
              <h2 className="text-3xl md:text-4xl font-black mb-6" style={{ color: "#1e3a8a" }}>
                從講台到 K 線：<br />現任數學老師的交易實驗
              </h2>
              <p className="text-gray-700 mb-4 leading-relaxed text-lg">
                韋大（韋秉中），現任數學老師，每天在教室教數學，同時在市場驗證交易的本質就是「期望值」。
              </p>
              <p className="text-gray-700 mb-6 leading-relaxed text-lg">
                用教數學的嚴謹，幫你把混亂的市場整理成一套 SOP。不是靠運氣，而是靠邏輯。
              </p>
              <div className="rounded-2xl p-6 border-l-4 mb-6" style={{ background: "#f0f4ff", borderColor: "#1e3a8a" }}>
                <p className="text-lg font-semibold italic" style={{ color: "#1e3a8a" }}>
                  「我教的不是明牌，是能在市場存活的數學模型。」
                </p>
                <p className="mt-4 text-base leading-relaxed"
                  style={{ color: "#d4af37", fontWeight: 600 }}>
                  如果你買過課、看過書、還是不知道自己哪裡出問題——這堂課設計的出發點，就是你。
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {([{ icon: <BookOpen size={20} />, label: "政大數理背景", href: undefined as string | undefined },
                  { icon: <Award size={20} />, label: "商業週刊報導", href: "https://www.businessweekly.com.tw/business/indep/1005313" },
                  { icon: <Users size={20} />, label: "200+ 學員", href: undefined as string | undefined },
                  { icon: <TrendingUp size={20} />, label: "系統化教學", href: undefined as string | undefined }]).map(({ icon, label, href }) => (
                  <div key={label} className="flex items-center gap-2 text-gray-700">
                    <span style={{ color: "#d4af37" }}>{icon}</span>
                    {href ? (
                      <a href={href} target="_blank" rel="noopener noreferrer"
                        className="font-medium text-sm underline decoration-dotted hover:text-blue-700 transition">
                        {label}
                      </a>
                    ) : (
                      <span className="font-medium text-sm">{label}</span>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ══ 媒體報導 ══ */}
      <section className="py-12 bg-gray-50">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
            <p className="text-center text-xs font-bold tracking-widest uppercase text-gray-400 mb-8">Media Coverage · 媒體報導</p>
            <a
              href="https://www.businessweekly.com.tw/business/indep/1005313"
              target="_blank"
              rel="noopener noreferrer"
              className="group max-w-2xl mx-auto flex flex-col sm:flex-row items-center gap-6 rounded-2xl p-6 sm:p-8 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 block"
              style={{ background: "#fff", border: "1px solid rgba(0,0,0,0.08)", boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}
            >
              {/* 商周 Logo 樣式 */}
              <div className="flex-shrink-0 flex items-center justify-center w-24 h-16 rounded-xl"
                style={{ background: "#c8102e" }}>
                <span className="text-white font-black text-2xl tracking-tight"
                  style={{ fontFamily: "'Noto Serif TC', serif", letterSpacing: "0.05em" }}>商周</span>
              </div>
              {/* 報導內容 */}
              <div className="flex-1 text-center sm:text-left">
                <div className="flex items-center gap-2 justify-center sm:justify-start mb-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded" style={{ background: "#c8102e", color: "#fff" }}>商業週刊</span>
                  <span className="text-xs text-gray-400">財經報導</span>
                </div>
                <p className="font-bold text-gray-900 text-base sm:text-lg leading-snug mb-2 group-hover:text-red-700 transition-colors">
                  數學補教名師提煉三大投資公式，以「我做我所見」簡明教學
                </p>
                <p className="text-sm text-gray-500">政大畢業的韋秉中，十年數學輔教經驗轉化為交易公式——這是商業週刊對韋大老師的報導</p>
                <div className="mt-3 flex items-center gap-1 justify-center sm:justify-start text-xs font-bold" style={{ color: "#c8102e" }}>
                  <span>閱讀完整報導</span>
                  <span>→</span>
                </div>
              </div>
            </a>
          </motion.div>
        </div>
      </section>

      {/* ══ 課程內容 ══ */}
      <section id="content" className="py-20 bg-gray-50">
        <div className="container">
          <h2 className="section-title">課程內容大綱</h2>
          <p className="section-subtitle">3 小時濃縮精華，讓你帶走可立即執行的交易 SOP</p>

          {/* 學完你能做到：三件事前言 */}
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }} transition={{ duration: 0.5 }}
            className="mb-12">
            <div className="text-center mb-6">
              <span className="tag-navy inline-block mb-3">🎯 上完這堂課，你將具備</span>
            </div>
            <div className="grid md:grid-cols-3 gap-5 max-w-4xl mx-auto">
              {[
                { icon: "🧠", title: "清楚自己為什麼進場", desc: "每筆進場都有數學依據，不再靠感覺或跟單。" },
                { icon: "🎯", title: "明確知道何時出場", desc: "停損與目標進場前設定完成，按 SOP 執行不靠情緒。" },
                { icon: "💪", title: "不依賴他人，自己完成交易", desc: "建立自己的交易系統，永遠能重複執行。" },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-3 rounded-xl p-4"
                  style={{ background: "white", border: "1px solid rgba(30,58,138,0.1)", boxShadow: "0 2px 12px rgba(30,58,138,0.06)" }}>
                  <span className="text-2xl flex-shrink-0 mt-0.5">{item.icon}</span>
                  <div>
                    <p className="font-black text-sm mb-1" style={{ color: "#1e3a8a" }}>{item.title}</p>
                    <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-4 mt-6 max-w-4xl mx-auto">
              <div className="flex-1 h-px" style={{ background: "rgba(30,58,138,0.15)" }} />
              <span className="text-sm font-bold" style={{ color: "#1e3a8a" }}>↓ 這是我們怎麼教的</span>
              <div className="flex-1 h-px" style={{ background: "rgba(30,58,138,0.15)" }} />
            </div>
          </motion.div>
          {/* 課程時間表圖片 */}
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}
            className="mb-10">
            <p className="text-center text-gray-500 text-sm mb-4">課程內容概覽</p>
            <img
              src="https://d2xsxph8kpxj0f.cloudfront.net/310519663184705004/Br8SEaa4BWWSk3QLjeCE6i/course-schedule-new_8402837f.png"
              alt="高勝率操盤濃縮實體班課程時間表"
              className="w-full max-w-3xl mx-auto rounded-2xl shadow-lg block"
              style={{ border: "1px solid rgba(30,58,138,0.15)" }}
            />
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {COURSE_CONTENTS.map((item, i) => (
              <motion.div key={item.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="card-light flex items-start gap-4">
                <div className="text-3xl flex-shrink-0">{item.icon}</div>
                <div>
                  <h3 className="font-bold text-gray-900 mb-1">{item.title}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ 課程現場照片 ══ */}
      <section className="py-20" style={{ background: "linear-gradient(180deg, #f8fafc 0%, #f0f4ff 100%)" }}>
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }} className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-4 text-sm font-bold"
              style={{ background: "rgba(30,58,138,0.08)", border: "1px solid rgba(30,58,138,0.2)", color: "#1e3a8a" }}>
              📸 真實課程現場
            </div>
            <h2 className="text-3xl md:text-4xl font-black mb-3" style={{ color: "#0f172a" }}>
              不是線上看片，是真正面對面的學習
            </h2>
            <p className="text-gray-500 text-lg">每一場都是小班制，韋大老師親自帶，現場即時解惑</p>
          </motion.div>

          {/* 主照片大圖 + 兩張小圖 */}
          <div className="grid md:grid-cols-2 gap-4 max-w-5xl mx-auto">
            {/* 左側：大圖 */}
            <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }} transition={{ duration: 0.6 }}
              className="relative group cursor-zoom-in rounded-2xl overflow-hidden shadow-lg"
              style={{ minHeight: "320px" }}
              onClick={() => setLightboxImage({ src: "/classroom/classroom-1.jpg", alt: "韋大期貨課程現場 — 學員專注學習中" })}>
              <img
                src="/classroom/classroom-1.jpg"
                alt="韋大期貨課程現場"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                style={{ minHeight: "320px" }}
              />
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center"
                style={{ background: "rgba(0,0,0,0.3)" }}>
                <span className="text-white font-bold text-sm bg-black/50 px-4 py-2 rounded-full">🔍 點擊放大</span>
              </div>
              <div className="absolute bottom-0 left-0 right-0 p-4"
                style={{ background: "linear-gradient(transparent, rgba(0,0,0,0.7))" }}>
                <p className="text-white font-bold text-sm">📍 滿場學員專注聆聽，座無虛席</p>
              </div>
            </motion.div>

            {/* 右側：上下兩張 */}
            <div className="flex flex-col gap-4">
              <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.1 }}
                className="relative group cursor-zoom-in rounded-2xl overflow-hidden shadow-lg flex-1"
                style={{ minHeight: "150px" }}
                onClick={() => setLightboxImage({ src: "/classroom/classroom-2.jpg", alt: "韋大老師現場教學 — 分析真實盤面" })}>
                <img
                  src="/classroom/classroom-2.jpg"
                  alt="韋大老師現場教學"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  style={{ minHeight: "150px" }}
                />
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center"
                  style={{ background: "rgba(0,0,0,0.3)" }}>
                  <span className="text-white font-bold text-sm bg-black/50 px-4 py-2 rounded-full">🔍 點擊放大</span>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-3"
                  style={{ background: "linear-gradient(transparent, rgba(0,0,0,0.7))" }}>
                  <p className="text-white font-bold text-sm">📊 真實盤面即時分析演示</p>
                </div>
              </motion.div>

              <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.2 }}
                className="relative group cursor-zoom-in rounded-2xl overflow-hidden shadow-lg flex-1"
                style={{ minHeight: "150px" }}
                onClick={() => setLightboxImage({ src: "/classroom/classroom-3.jpg", alt: "韋大老師解說交易公式 — 用數學邏輯交易" })}>
                <img
                  src="/classroom/classroom-3.jpg"
                  alt="韋大老師解說交易公式"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  style={{ minHeight: "150px" }}
                />
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center"
                  style={{ background: "rgba(0,0,0,0.3)" }}>
                  <span className="text-white font-bold text-sm bg-black/50 px-4 py-2 rounded-full">🔍 點擊放大</span>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-3"
                  style={{ background: "linear-gradient(transparent, rgba(0,0,0,0.7))" }}>
                  <p className="text-white font-bold text-sm">✍️ 親授交易公式，板書清晰易懂</p>
                </div>
              </motion.div>
            </div>
          </div>

          {/* 數字亮點 */}
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }} transition={{ delay: 0.3 }}
            className="mt-10 grid grid-cols-3 gap-4 max-w-2xl mx-auto">
            {[
              { num: "200+", label: "累計學員人數" },
              { num: "小班制", label: "每場限額，保證品質" },
              { num: "100%", label: "親自授課，不外包" },
            ].map((item, i) => (
              <div key={i} className="text-center p-4 rounded-2xl"
                style={{ background: "white", border: "1.5px solid rgba(30,58,138,0.1)", boxShadow: "0 2px 12px rgba(30,58,138,0.06)" }}>
                <p className="text-2xl font-black mb-1" style={{ color: "#1e3a8a" }}>{item.num}</p>
                <p className="text-xs text-gray-500 font-semibold">{item.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ══ 學員見證 ══ */}
      <section id="testimonials" className="py-20 bg-white">
        <div className="container">
          <h2 className="section-title">真實的轉變，來自真實的學員</h2>
          <p className="section-subtitle">已有超過 200+ 位台灣學員透過數學邏輯重新定義交易</p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t, i) => (
              <motion.div key={t.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="card-light">
                <div className="flex gap-0.5 mb-3">
                  {[...Array(5)].map((_, j) => <Star key={j} size={16} fill="#d4af37" color="#d4af37" />)}
                </div>
                <p className="text-gray-700 leading-relaxed mb-4 text-sm">「{t.content}」</p>
                <div className="flex items-center gap-3 pt-3 border-t border-gray-100">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-sm"
                    style={{ background: "linear-gradient(135deg, #1e3a8a, #1e40af)" }}>
                    {t.name[0]}
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.role} / {t.city}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ HERO ══ */}
      <section className="relative min-h-screen flex items-center overflow-hidden"
        style={{ background: "linear-gradient(135deg, #f0f4ff 0%, #e8f0fe 40%, #f8fafc 100%)" }}>
        <div className="absolute top-20 right-10 w-96 h-96 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, #1e3a8a 0%, transparent 70%)" }} />
        <div className="absolute bottom-20 left-10 w-64 h-64 rounded-full opacity-10 blur-3xl"
          style={{ background: "radial-gradient(circle, #d4af37 0%, transparent 70%)" }} />
        <div className="container relative z-10 py-20">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7 }}>
              <span className="tag-navy mb-4 inline-block">★ 現任數學老師親授</span>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-black leading-tight mb-6" style={{ color: "#0f172a" }}>
                期貨不是賭博，<br />
                <span style={{ color: "#1e3a8a" }}>是</span>
                <span style={{ color: "#d4af37" }}> 高勝率 </span>
                <span style={{ color: "#1e3a8a" }}>的數學</span>
              </h1>
              <p className="text-lg text-gray-600 mb-4 leading-relaxed">
                用 <strong>SOP 系統化思維</strong>取代情緒交易，讓每一筆進場都有邏輯依據。
              </p>
              <div className="flex flex-wrap gap-3 mb-5">
                {activeSessions && activeSessions.length > 0 ? (
                  activeSessions.map(s => (
                    <div key={s.id} className="flex items-center gap-2 bg-white rounded-xl px-4 py-2.5 shadow-sm border border-gray-100">
                      <Calendar size={16} style={{ color: "#1e3a8a" }} />
                      <span className="text-sm font-semibold text-gray-700">{s.date} {s.time}</span>
                      <span className="text-xs text-gray-400">·</span>
                      <MapPin size={14} style={{ color: "#1e3a8a" }} />
                      <span className="text-sm font-semibold text-gray-700">{s.location.split("（")[0]}</span>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        s.remaining <= 0 ? "bg-red-100 text-red-600" :
                        s.remaining <= 5 ? "bg-amber-100 text-amber-600" :
                        "bg-green-100 text-green-600"
                      }`}>
                        {s.remaining <= 0 ? "已額滿" : `剩 ${s.remaining} 名`}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="flex items-center gap-2 bg-amber-50 rounded-xl px-4 py-2.5 border border-amber-200">
                    <MessageCircle size={16} style={{ color: "#d97706" }} />
                    <span className="text-sm font-semibold text-amber-700">目前無開放報名場次，加 LINE 詢問下期開課</span>
                  </div>
                )}
              </div>

              {/* 倒數計時器：有開放報名場次時才顯示 */}
              {nextSession && !countdown.expired && (
                <div className="mb-6 p-4 rounded-2xl" style={{ background: "linear-gradient(135deg, #f0f4ff, #e8f0fe)", border: "1px solid #bfdbfe" }}>
                  <p className="text-xs font-bold text-blue-600 mb-2 text-center">距離課程開始還有</p>
                  <div className="flex justify-center gap-3">
                    {[{ v: countdown.days, u: "天" }, { v: countdown.hours, u: "時" }, { v: countdown.minutes, u: "分" }, { v: countdown.seconds, u: "秒" }].map(({ v, u }) => (
                      <div key={u} className="text-center">
                        <div className="w-14 h-14 rounded-xl flex items-center justify-center font-black text-2xl shadow-sm" style={{ background: "#1e3a8a", color: "white" }}>
                          {String(v).padStart(2, "0")}
                        </div>
                        <p className="text-xs text-gray-500 mt-1 font-semibold">{u}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {nextSession && countdown.expired && (
                <div className="mb-6 p-3 rounded-2xl text-center" style={{ background: "#f0fdf4", border: "1px solid #86efac" }}>
                  <p className="text-sm font-black text-green-700">課程進行中！歡迎入場 🎉</p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-4">
                {isSoldOut ? (
                  <button onClick={openLine} className="btn-line text-lg px-10 py-4 rounded-xl flex-1">
                    <MessageCircle size={20} />名額已滿，加 LINE 候補
                  </button>
                ) : (
                  <button onClick={() => setShowPaymentModal(true)} className="btn-gold text-lg px-10 py-4 rounded-xl">
                    立即報名 NT$2,980
                  </button>
                )}
                <button onClick={openLine} className="btn-line text-base px-8 py-4 rounded-xl">
                  <MessageCircle size={20} />LINE 詢問課程
                </button>
              </div>
              <div className="mt-4 flex items-center justify-center gap-2 px-4 py-3 rounded-xl"
                style={{ background: "linear-gradient(135deg, #fff7e6, #fff3cd)", border: "2px solid #d4af37" }}>
                <span className="text-xl">🛡️</span>
                <p className="text-sm font-black" style={{ color: "#92400e" }}>
                  當日不滿意，無條件全額退費
                </p>
              </div>
              <p className="text-xs text-gray-400 mt-3">* 投資涉及風險，應謹慎評估個人承擔能力</p>
            </motion.div>
            <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, delay: 0.2 }}
              className="flex justify-center md:justify-end">
              <div className="relative">
                <div className="absolute -inset-4 rounded-3xl opacity-30 blur-xl"
                  style={{ background: "linear-gradient(135deg, #1e3a8a, #d4af37)" }} />
                <div className="relative">
                  <img src={TEACHER_PHOTO} alt="韋大老師 - 期貨實驗室創辦人"
                    className="w-72 md:w-80 lg:w-96 h-auto rounded-3xl shadow-2xl object-cover object-top"
                    style={{ maxHeight: "70vh" }} />
                  <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap">
                    <span className="tag-gold px-6 py-2 shadow-lg text-base font-bold">★ 韋大老師</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.4 }}
            className="grid grid-cols-3 gap-4 mt-20 max-w-2xl">
            {[{ num: "200+", label: "累計學員" }, { num: "5年+", label: "教學經驗" }, { num: "90%+", label: "學員好評率" }].map(({ num, label }) => (
              <div key={label} className="bg-white/80 backdrop-blur-sm rounded-2xl p-4 text-center shadow-sm border border-white">
                <p className="text-2xl md:text-3xl font-black" style={{ color: "#1e3a8a" }}>{num}</p>
                <p className="text-xs text-gray-500 mt-1">{label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ══ 退費保證 ══ */}
      <section className="py-20 relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #0f172a 100%)" }}>
        {/* 裝飾光暈 */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full opacity-10 blur-3xl"
            style={{ background: "#d4af37" }} />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full opacity-10 blur-3xl"
            style={{ background: "#d4af37" }} />
        </div>
        <div className="container relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }} transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto text-center">
            {/* 大標題 */}
            <div className="inline-flex items-center gap-3 mb-6 px-6 py-3 rounded-full"
              style={{ background: "rgba(212,175,55,0.15)", border: "1px solid rgba(212,175,55,0.4)" }}>
              <span className="text-2xl">🛡️</span>
              <span className="font-bold text-sm tracking-widest" style={{ color: "#d4af37" }}>零風險保證</span>
            </div>
            <h2 className="text-4xl md:text-6xl font-black text-white mb-4 leading-tight">
              不滿意，
              <span style={{ color: "#d4af37" }}>全額退費</span>
            </h2>
            <p className="text-2xl md:text-3xl font-black mb-8" style={{ color: "#f0d060" }}>
              當日課程結束前告知，無需任何理由
            </p>
            {/* 三大保證卡片 */}
            <div className="grid md:grid-cols-3 gap-5 mb-10">
              {[
                { icon: "💰", title: "全額退費", desc: "不是部分、不是折扣，是 NT$2,980 全額退回您的口袋" },
                { icon: "⏰", title: "當日有效", desc: "課程結束前告知老師即可，無需填表、無需審核" },
                { icon: "🤝", title: "無條件執行", desc: "不問原因，只要你說不滿意，我們尊重你的決定" },
              ].map(({ icon, title, desc }) => (
                <div key={title}
                  className="rounded-2xl p-6 text-center"
                  style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(212,175,55,0.3)" }}>
                  <div className="text-4xl mb-3">{icon}</div>
                  <h3 className="text-xl font-black text-white mb-2">{title}</h3>
                  <p className="text-blue-200 text-sm leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
            {/* 底部小字 */}
            <div className="rounded-2xl px-8 py-5 inline-block"
              style={{ background: "rgba(212,175,55,0.12)", border: "1px solid rgba(212,175,55,0.3)" }}>
              <p className="text-white text-lg font-bold">
                我們對課程品質有信心，所以敗得起這個承諾。
              </p>
              <p className="text-blue-300 text-sm mt-1">
                報名就是零風險——你只有得到，沒有損失。
              </p>
            </div>
            {/* CTA */}
            <div className="mt-10">
              <button onClick={() => setShowPaymentModal(true)}
                className="btn-gold text-xl px-14 py-5 rounded-2xl shadow-2xl">
                零風險立即報名 NT$2,980
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ══ 課程資訊 & 報名 ══ */}
      <section id="pricing" className="py-20" style={{ background: "linear-gradient(135deg, #f0f4ff 0%, #e8f0fe 100%)" }}>
        <div className="container">
          <h2 className="section-title">立即報名</h2>
          <p className="section-subtitle">限額開課，名額有限，立即確保您的席位</p>
          {/* 課程包含內容 */}
          <div className="max-w-2xl mx-auto mb-8">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 px-6 py-5">
              <h4 className="font-bold text-gray-800 mb-3">課程包含：</h4>
              <div className="grid sm:grid-cols-2 gap-2">
                {["3 小時高密度實體課程", "課程講義與資料", "老師親自答疑", "高勝率 SOP 模板", "風控計算工具"].map(item => (
                  <div key={item} className="flex items-center gap-2 text-sm text-gray-700">
                    <CheckCircle size={16} style={{ color: "#1e3a8a" }} className="flex-shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 場次列表 */}
          <div className="max-w-4xl mx-auto">
            {activeSessions && activeSessions.length > 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {activeSessions.map(s => (
                  <motion.div key={s.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                    className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100 flex flex-col">
                    <div className="px-6 py-5 text-white" style={{ background: "linear-gradient(135deg, #1e3a8a, #1e40af)" }}>
                      <p className="text-blue-200 text-xs mb-1">{COURSE_NAME}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-black">{s.date}</span>
                        <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                          s.remaining <= 0 ? "bg-red-500/30 text-red-200" :
                          s.remaining <= 5 ? "bg-amber-500/30 text-amber-200" :
                          "bg-green-500/30 text-green-200"
                        }`}>
                          {s.remaining <= 0 ? "已額滿" : `剩 ${s.remaining} 名`}
                        </span>
                      </div>
                    </div>
                    <div className="px-6 py-4 flex-1 flex flex-col gap-3">
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <Clock size={15} style={{ color: "#1e3a8a" }} />
                        <span>{s.time}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <MapPin size={15} style={{ color: "#1e3a8a" }} />
                        <span>{s.location}</span>
                      </div>
                      <div className="mt-1 p-3 rounded-xl text-center" style={{ background: "linear-gradient(135deg, #f0f4ff, #e8f0fe)" }}>
                        <p className="text-xs text-gray-500 mb-0.5">課程費用</p>
                        <p className="text-2xl font-black" style={{ color: "#1e3a8a" }}>NT$ {s.price.toLocaleString()}</p>
                      </div>
                      <div className="mt-auto pt-2 flex flex-col gap-2">
                        {s.remaining <= 0 ? (
                          <button onClick={openLine} className="btn-line w-full text-sm py-3 rounded-xl">
                            <MessageCircle size={16} />加 LINE 候補
                          </button>
                        ) : (
                          <button onClick={() => setShowPaymentModal(true)} className="btn-gold w-full text-base py-3 rounded-xl">
                            選擇此場次報名
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                className="bg-white rounded-3xl shadow-xl overflow-hidden border border-amber-200 max-w-lg mx-auto">
                <div className="px-8 py-6 text-white text-center" style={{ background: "linear-gradient(135deg, #1e3a8a, #1e40af)" }}>
                  <h3 className="text-2xl font-black mb-1">{COURSE_NAME}</h3>
                  <p className="text-blue-200 text-sm">高勝率操盤 × 風控思維 × SOP 建立</p>
                </div>
                <div className="px-8 py-6">
                  <div className="rounded-2xl p-6 text-center mb-6" style={{ background: "linear-gradient(135deg, #fff7e6, #fff3cd)", border: "2px solid #d4af37" }}>
                    <p className="text-lg font-black mb-2" style={{ color: "#92400e" }}>目前無開放報名的場次</p>
                    <p className="text-sm text-amber-700 mb-4">下期開課資訊將優先通知 LINE 好友，點下方加入候补名單</p>
                    <button onClick={openLine} className="btn-line px-8 py-3 rounded-xl">
                      <MessageCircle size={18} />加 LINE 詢問下期開課
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
            <div className="mt-6 flex items-center justify-center gap-2 px-4 py-3 rounded-xl max-w-lg mx-auto"
              style={{ background: "linear-gradient(135deg, #fff7e6, #fff3cd)", border: "2px solid #d4af37" }}>
              <span className="text-xl">🛡️</span>
              <p className="text-sm font-black" style={{ color: "#92400e" }}>
                當日不滿意，無條件全額退費
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ══ FAQ ══ */}
      <section className="py-20 bg-white">
        <div className="container max-w-3xl">
          <h2 className="section-title">常見問題</h2>
          <p className="section-subtitle">有任何疑問，歡迎直接加 LINE 詢問</p>
          <div className="space-y-4">
            {[
              { q: "這堂課適合完全沒有期貨經驗的人嗎？", a: "完全適合！課程從基礎概念出發，用數學老師的邏輯拆解期貨交易，即使是零基礎也能快速上手。" },
              { q: "課程地點在哪裡？", a: nextSession ? `課程地點在${nextSession.location}，報名後將以 LINE 通知詳細地址與停車資訊。` : "課程地點將於報名後以 LINE 通知，請加 LINE 詢問最新開課資訊。" },
              { q: "付款後如何確認報名成功？", a: "信用卡付款完成後系統會自動確認；銀行轉帳請加 LINE 傳送截圖，我們將在 3 小時內確認並通知您。" },
              { q: "課程可以錄影或錄音嗎？", a: "為保護所有學員的學習品質，課程現場不開放錄影錄音。課程講義將提供電子版供複習使用。" },
              { q: "名額有多少？", a: "為確保每位學員都能獲得充分的互動與解答，本次課程採小班制，名額有限，建議盡早報名。" },
              { q: "我買過很多課程但都沒用，這堂課有什麼不同？", a: "大多數課程教的是「技術指標」，但忍略了最關鍵的一層：你有沒有自己的進場邏輯。這堂課不教指標，而是幫你建立一套屬於自己的「進場 SOP」——用數學期望値計算每一筆交易的合理性。上完課之後，你每次進場都能說出具體的數學依據，而不是靠感覺跟單。" },
            ].map(({ q, a }, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.05 }} className="card-light">
                <h4 className="font-bold text-gray-900 mb-2 flex items-start gap-2">
                  <span style={{ color: "#d4af37" }} className="flex-shrink-0 mt-0.5">Q.</span>{q}
                </h4>
                <p className="text-gray-600 text-sm leading-relaxed pl-5">{a}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ 最終 CTA ══ */}
      <section className="py-20 text-white" style={{ background: "linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%)" }}>
        <div className="container text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <h2 className="text-3xl md:text-4xl font-black mb-4">
              準備好開始你的<span style={{ color: "#d4af37" }}> 高勝率交易之路 </span>了嗎？
            </h2>
            <p className="text-blue-200 text-lg mb-8 max-w-xl mx-auto">
              {nextSession
                ? `${nextSession.date} ${nextSession.time}，${nextSession.location.split("（")[0]}，限額小班制，名額有限`
                : "限額小班制，加 LINE 詢問下期開課時間"}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button onClick={() => setShowPaymentModal(true)} className="btn-gold text-lg px-12 py-4 rounded-xl">
                立即報名 NT$2,980
              </button>
              <button onClick={openLine} className="btn-line text-base px-8 py-4 rounded-xl">
                <MessageCircle size={20} />LINE 詢問 {LINE_ID}
              </button>
            </div>
            <div className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-full"
              style={{ background: "rgba(212,175,55,0.2)", border: "1px solid rgba(212,175,55,0.5)" }}>
              <span>🛡️</span>
              <span className="text-sm font-black" style={{ color: "#f0d060" }}>當日不滿意，無條件全額退費</span>
            </div>
            <p className="text-blue-300 text-xs mt-3">* 投資涉及風險，應謹慎評估個人承擔能力</p>
          </motion.div>
        </div>
      </section>

      {/* ══ FOOTER ══ */}
      <footer className="py-8 bg-gray-900 text-gray-400 text-center text-sm">
        <div className="container">
          <p className="font-bold text-white mb-1">韋大期貨 · 期貨實驗室</p>
          <p className="mb-3">LINE 官方帳號：{LINE_ID}</p>
          <div className="flex flex-col items-center gap-1 text-xs">
            <span>© 2025 玩新教育有限公司　統編：96848139</span>
            <span>投資有風險，交易需謹慎</span>
          </div>
        </div>
      </footer>

      {/* ══ 浮動 CTA ══ */}
      <div className="fixed bottom-6 right-6 z-30 flex flex-col gap-3">
        <button onClick={openLine}
          className="w-14 h-14 rounded-full shadow-xl flex items-center justify-center text-white transition-transform hover:scale-110"
          style={{ background: "#00b900" }} title="加 LINE 詢問">
          <MessageCircle size={24} />
        </button>
        <button onClick={() => setShowPaymentModal(true)}
          className="w-14 h-14 rounded-full shadow-xl flex items-center justify-center transition-transform hover:scale-110"
          style={{ background: "linear-gradient(135deg, #d4af37, #f0d060)", color: "#0f172a" }} title="立即報名">
          <Phone size={24} />
        </button>
      </div>

      {/* ══ 付款 Modal ══ */}
      <AnimatePresence>
        {showPaymentModal && <PaymentModal onClose={() => setShowPaymentModal(false)} />}
      </AnimatePresence>

      {/* 燈箱 Lightbox */}
      {lightboxImage && (
        <Lightbox src={lightboxImage.src} alt={lightboxImage.alt} onClose={() => setLightboxImage(null)} />
      )}
    </div>
  );
}
