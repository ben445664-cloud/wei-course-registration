import { motion } from "framer-motion";
import { CheckCircle, Mail, MessageCircle, Shield } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "wouter";

const LINE_URL = "https://line.me/R/oaMessage/@futures_lab/" + encodeURIComponent("我要詢問實體課內容");
const LINE_ID = "@futures_lab";

export default function ThankYou() {
  const [confetti, setConfetti] = useState<
    { id: number; x: number; color: string; delay: number; size: number; shape: string }[]
  >([]);
  const isAtm = new URLSearchParams(window.location.search).get("method") === "atm";

  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).fbq) {
      (window as any).fbq('track', 'Purchase', {
        value: 2980, currency: 'TWD',
        content_name: '韋大期貨｜高勝率操盤濃縮實體班',
        content_type: 'product',
      });
    }
  }, []);

  useEffect(() => {
    const colors = ["#d4af37", "#1e3a8a", "#22c55e", "#f59e0b", "#3b82f6", "#e11d48"];
    const shapes = ["rounded-sm", "rounded-full", "rotate-45"];
    const items = Array.from({ length: 36 }, (_, i) => ({
      id: i, x: Math.random() * 100,
      color: colors[Math.floor(Math.random() * colors.length)],
      delay: Math.random() * 2.5, size: Math.random() * 9 + 5,
      shape: shapes[Math.floor(Math.random() * shapes.length)],
    }));
    setConfetti(items);
  }, []);

  return (
    <div className="min-h-screen relative overflow-hidden"
      style={{ background: "linear-gradient(160deg, #f0f4ff 0%, #e8f0fe 50%, #f8fafc 100%)" }}>
      <div className="absolute top-10 right-0 w-[500px] h-[500px] rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ background: "radial-gradient(circle, #1e3a8a 0%, transparent 70%)" }} />
      <div className="absolute bottom-0 left-0 w-72 h-72 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ background: "radial-gradient(circle, #d4af37 0%, transparent 70%)" }} />

      {confetti.map((c) => (
        <motion.div key={c.id} className={`absolute top-0 pointer-events-none ${c.shape}`}
          style={{ left: `${c.x}%`, width: c.size, height: c.size, background: c.color, opacity: 0.85 }}
          initial={{ y: -20, rotate: 0, opacity: 0.9 }}
          animate={{ y: "110vh", rotate: 540, opacity: 0 }}
          transition={{ duration: 3.5 + Math.random() * 2, delay: c.delay, ease: "easeIn" }} />
      ))}

      <div className="relative z-10 flex flex-col items-center px-4 py-14 max-w-2xl mx-auto">
        <motion.div initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.1 }} className="mb-5">
          <div className="w-24 h-24 rounded-full flex items-center justify-center shadow-xl"
            style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}>
            <CheckCircle className="text-white" size={52} strokeWidth={2.5} />
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }} className="text-center mb-8">
          <h1 className="text-2xl md:text-3xl font-black mb-2 leading-snug" style={{ color: "#1e3a8a" }}>
            歡迎加入韋大期貨｜高勝率操盤濃縮實體班
          </h1>
          <p className="text-gray-600 text-base">恭喜您完成報名與資料填寫！我們已經收到您的回覆。</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.38 }} className="w-full rounded-2xl p-5 mb-5 shadow-sm"
          style={{ background: "white", border: "1.5px solid #e2e8f0" }}>
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
              style={{ background: "rgba(30,58,138,0.1)" }}>
              <Mail size={18} style={{ color: "#1e3a8a" }} />
            </div>
            <div>
              <p className="font-bold text-gray-800 mb-1">接下來會發生什麼？</p>
              {isAtm ? (
                <>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    請於 <strong>隔天 23:59 前</strong>完成轉帳，逾期名額將自動釋出。
                  </p>
                  <div className="mt-2 px-3 py-2 rounded-xl bg-orange-50 border border-orange-200 flex items-start gap-2">
                    <span className="text-orange-500 text-base mt-0.5">⚠️</span>
                    <p className="text-orange-700 text-xs leading-relaxed">
                      轉帳完成後，請加 LINE 傳送轉帳截圖，團隊核對後將寄送「專屬課前通知」與「實體上課地點資訊」到您的 Email。
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-gray-600 text-sm leading-relaxed">
                  團隊會在 <strong>3 小時內</strong>核對您的款項，並將「專屬課前通知」與「實體上課地點資訊」寄到您留下的 Email，請密切留意信箱。
                </p>
              )}
              <p className="text-gray-400 text-xs mt-1.5">若沒看到，請檢查一下垃圾信件夾喔 📬</p>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }} className="w-full rounded-2xl p-5 mb-5 shadow-md"
          style={{ background: "linear-gradient(135deg, #06c755 0%, #04a344 100%)" }}>
          <div className="flex items-start gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <MessageCircle size={18} className="text-white" />
            </div>
            <div>
              <p className="font-black text-white text-base">📌 下一步，請務必完成這件事</p>
              <p className="text-green-100 text-sm leading-relaxed mt-1">
                為了確保您不錯過任何重要通知，也方便課前交流，請務必加入官方 LINE，並傳送一句：
              </p>
              <p className="text-white font-bold text-sm mt-2 bg-white/20 rounded-lg px-3 py-2 inline-block">
                「我是ＯＯＯ，已報名實體課！」
              </p>
            </div>
          </div>
          <a href={LINE_URL} target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl font-black text-base shadow-md transition-transform hover:scale-[1.02] active:scale-95"
            style={{ background: "white", color: "#06c755" }}>
            <MessageCircle size={20} /> 點此加入 LINE 官方帳號 {LINE_ID}
          </a>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.62 }} className="w-full rounded-2xl p-5 mb-8 shadow-sm"
          style={{ background: "white", border: "1.5px solid rgba(212,175,55,0.35)" }}>
          <div className="flex items-center gap-2 mb-4">
            <Shield size={20} style={{ color: "#d4af37" }} />
            <p className="font-black text-gray-800">🛡️ 韋大老師的「雙重零風險」退費承諾</p>
          </div>
          <p className="text-gray-500 text-sm mb-4 leading-relaxed">
            交易需要嚴格設停損，但投資自己的腦袋不需要承擔風險！為了讓您 100% 安心學習，本課程提供以下保證：
          </p>
          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-xl p-3" style={{ background: "rgba(212,175,55,0.07)" }}>
              <span className="text-lg flex-shrink-0">①</span>
              <div>
                <p className="font-bold text-gray-800 text-sm">課前猶豫期</p>
                <p className="text-gray-500 text-xs leading-relaxed mt-0.5">
                  課程舉辦的 <strong>7 個工作天前（含）</strong>提出取消，無條件「全額退費」。
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl p-3" style={{ background: "rgba(212,175,55,0.07)" }}>
              <span className="text-lg flex-shrink-0">②</span>
              <div>
                <p className="font-bold text-gray-800 text-sm">當天滿意度保證</p>
                <p className="text-gray-500 text-xs leading-relaxed mt-0.5">
                  課程當天若您全程參與，卻認為教學內容對您毫無幫助，請於下課時直接向工作人員提出，一樣無條件「全額退費」，絕不囉嗦。
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75 }}
          className="text-center mb-6">
          <p className="text-gray-500 text-sm leading-relaxed">
            期待在實體課堂上，用最純粹的數學邏輯，<br />
            為您建構全新的交易視野！<strong>我們現場見！</strong>
          </p>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.85 }}>
          <Link href="/"><span className="text-sm text-gray-400 hover:text-gray-600 transition cursor-pointer underline underline-offset-2">← 返回首頁</span></Link>
        </motion.div>
      </div>
    </div>
  );
}
