"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  QrCode,
  Printer,
  LogOut,
  Clock,
  Activity,
  Dumbbell,
  MessageSquare,
  Calendar,
  ShieldCheck,
  UserCheck,
  Send,
  ArrowRight,
  Lock,
  Mail,
  KeyRound,
  User,
  Coffee,
  ShoppingCart,
  Plus,
  Minus,
} from "lucide-react";
import PwaInstallButton from "@/components/PwaInstallButton";
import OrcaSignature from "@/components/OrcaSignature";

export default function MemberPortalPage() {
  const [member, setMember] = useState<any>(null);
  const [qrFallback, setQrFallback] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"CARD" | "CAFE" | "INBODY" | "WORKOUT" | "ATTENDANCE" | "CHAT">("CARD");

  // Cafe & Supplements Member Orders
  const [cafeProducts, setCafeProducts] = useState<any[]>([]);
  const [myOrders, setMyOrders] = useState<any[]>([]);
  const [orderCart, setOrderCart] = useState<Array<{ product: any; quantity: number }>>([]);
  const [orderNote, setOrderNote] = useState("");
  const [orderMsg, setOrderMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Auth form states
  const [authMode, setAuthMode] = useState<"PASSWORD" | "OTP">("PASSWORD");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState<"MALE" | "FEMALE">("MALE");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  // Member Details
  const [menSchedule, setMenSchedule] = useState<any[]>([]);
  const [womenSchedule, setWomenSchedule] = useState<any[]>([]);
  const [inbodyRecords, setInbodyRecords] = useState<any[]>([]);
  const [workoutPlans, setWorkoutPlans] = useState<any[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<any[]>([]);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("zee_member_session");
      if (saved) {
        const parsed = JSON.parse(saved);
        setMember(parsed);
      }
    } catch {}

    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setMenSchedule(d.menScheduleList || []);
          setWomenSchedule(d.womenScheduleList || []);
        }
      })
      .catch(() => {});

    try {
      const saved = localStorage.getItem("zee_member_session");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.id) {
          fetch(`/api/members?id=${encodeURIComponent(parsed.id)}`)
            .then((r) => r.json())
            .then((d) => {
              if (d.success && d.member) {
                setMember(d.member);
                localStorage.setItem("zee_member_session", JSON.stringify(d.member));
              }
            })
            .catch(() => {});
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!member) return;

    // Ensure crisp printable QR image
    const qrPayload = JSON.stringify({
      code: member.memberCode,
      phone: member.phone,
      name: member.name,
      gender: member.gender,
    });
    QRCode.toDataURL(qrPayload, {
      width: 320,
      margin: 1,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then(setQrFallback)
      .catch(() => {});

    // Load InBody, Workouts, Attendance & Chat
    fetch(`/api/inbody?memberId=${member.id}`)
      .then((r) => r.json())
      .then((d) => d.success && setInbodyRecords(d.records || []))
      .catch(() => {});

    fetch(`/api/workout-plans?memberId=${member.id}`)
      .then((r) => r.json())
      .then((d) => d.success && setWorkoutPlans(d.plans || []))
      .catch(() => {});

    fetch(`/api/attendance?memberId=${member.id}&limit=30`)
      .then((r) => r.json())
      .then((d) => d.success && setAttendanceLogs(d.checkIns || []))
      .catch(() => {});

    fetch(`/api/chat?memberId=${member.id}&readerType=MEMBER`)
      .then((r) => r.json())
      .then((d) => d.success && setChatMessages(d.messages || []))
      .catch(() => {});

    fetch("/api/pos")
      .then((r) => r.json())
      .then((d) => d.success && setCafeProducts(d.products || []))
      .catch(() => {});

    fetch(`/api/orders?memberId=${member.id}`)
      .then((r) => r.json())
      .then((d) => d.success && setMyOrders(d.orders || []))
      .catch(() => {});
  }, [member]);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/auth/member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "LOGIN_PASSWORD", phone, password }),
      });
      const data = await res.json();
      if (data.success && data.member) {
        setMember(data.member);
        localStorage.setItem("zee_member_session", JSON.stringify(data.member));
      } else {
        setAuthError(data.error || "بيانات الدخول غير صحيحة");
      }
    } catch {
      setAuthError("حدث خطأ في الاتصال بالخادم");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    setAuthSuccess(null);
    try {
      const res = await fetch("/api/auth/member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REQUEST_OTP", name, phone, email, gender }),
      });
      const data = await res.json();
      if (data.success) {
        setOtpSent(true);
        setAuthSuccess(data.message);
      } else {
        setAuthError(data.error || "تعذر إرسال رمز التحقق");
      }
    } catch {
      setAuthError("حدث خطأ في الاتصال");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/auth/member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "VERIFY_OTP", phone, code: otpCode }),
      });
      const data = await res.json();
      if (data.success && data.member) {
        setMember(data.member);
        localStorage.setItem("zee_member_session", JSON.stringify(data.member));
      } else {
        setAuthError(data.error || "رمز التحقق غير صحيح");
      }
    } catch {
      setAuthError("فشل التحقق من الرمز");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !member) return;
    const text = chatInput.trim();
    setChatInput("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderType: "MEMBER",
          senderId: member.id,
          receiverType: "STAFF",
          memberId: member.id,
          content: text,
        }),
      });
      const data = await res.json();
      if (data.success && data.message) {
        setChatMessages((prev) => [...prev, data.message]);
      }
    } catch {}
  };

  const handleLogout = () => {
    localStorage.removeItem("zee_member_session");
    setMember(null);
  };

  // Unauthenticated View
  if (!member) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6" dir="rtl">
        <div className="max-w-md w-full mx-auto my-auto space-y-5">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-700"
            >
              <ArrowRight size={15} />
              <span>الرئيسية</span>
            </Link>
            <PwaInstallButton variant="compact" target="member" />
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
            <div className="text-center space-y-2">
              <img
                src="/zee-logo.jpg"
                alt="ZEE GYM"
                className="w-16 h-16 rounded-2xl border border-slate-200 mx-auto object-cover shadow-xs"
              />
              <h1 className="text-xl font-black text-slate-900">بوابة وكارت المشتركين — ZEE GYM</h1>
              <p className="text-xs text-slate-500">
                استعرض كارت الـ QR الشخصي بصورتك، مواعيد التمرين، الاشتراكات، وقياسات InBody
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("PASSWORD");
                  setAuthError(null);
                }}
                className={`py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                  authMode === "PASSWORD" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                }`}
              >
                دخول بكلمة المرور
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("OTP");
                  setAuthError(null);
                }}
                className={`py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                  authMode === "OTP" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                }`}
              >
                تفعيل بكود الإيميل
              </button>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                {authError}
              </div>
            )}
            {authSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                {authSuccess}
              </div>
            )}

            {authMode === "PASSWORD" ? (
              <form onSubmit={handlePasswordLogin} autoComplete="off" className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">رقم الموبايل المسجل</label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    autoComplete="off"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-right focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">كلمة المرور</label>
                  <div className="relative">
                    <input
                      type="password"
                      required
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                    />
                    <Lock size={15} className="absolute left-3 top-3 text-slate-400" />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm transition cursor-pointer disabled:opacity-60"
                >
                  {authLoading ? "جاري التحقق..." : "فتح كارت العضوية والـ QR"}
                </button>
              </form>
            ) : !otpSent ? (
              <form onSubmit={handleRequestOtp} autoComplete="off" className="space-y-3">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="الاسم بالكامل"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm"
                />
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="رقم الموبايل"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-right"
                />
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="البريد الإلكتروني لاستلام كود التفعيل"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-right"
                />
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as "MALE" | "FEMALE")}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm font-bold"
                >
                  <option value="MALE">قسم الرجال (MEN)</option>
                  <option value="FEMALE">قسم السيدات (LADIES)</option>
                </select>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Mail size={15} />
                  <span>{authLoading ? "جاري الإرسال..." : "إرسال رمز التفعيل"}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="أدخل رمز الـ 6 أرقام"
                  className="w-full px-3.5 py-3 rounded-xl bg-slate-50 border border-emerald-400 text-center text-lg font-mono font-black tracking-widest"
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 rounded-xl bg-emerald-600 text-white font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <KeyRound size={15} />
                  <span>تأكيد والدخول</span>
                </button>
              </form>
            )}
          </div>
        </div>

        <OrcaSignature compact className="mt-6" />
      </div>
    );
  }

  const latestSub = member.subscriptions?.[0];
  const now = new Date();
  const isExpired = latestSub ? new Date(latestSub.endDate) < now || latestSub.status === "EXPIRED" : true;
  const isFrozen = latestSub?.status === "FROZEN" || member.status === "FROZEN";
  const daysLeft = latestSub
    ? Math.max(0, Math.ceil((new Date(latestSub.endDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
    : 0;
  const isLadies = member.gender === "FEMALE";
  const scheduleForMember = isLadies ? womenSchedule : menSchedule;
  const qrImgSrc = qrFallback || member.qrCode;
  const staffAlertsCount = chatMessages.filter((m) => m.senderType === "STAFF").length;
  const remainingAmount = Number(latestSub?.remainingAmount || 0);
  const isExpiringSoon = !isExpired && !isFrozen && daysLeft <= 5;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-10" dir="rtl">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 print:hidden">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img src="/zee-logo.jpg" alt="ZEE GYM" className="w-10 h-10 rounded-xl border border-slate-200" />
            <div>
              <h1 className="text-sm font-black text-slate-900">عضوية ZEE GYM الرقمية</h1>
              <p className="text-[11px] text-slate-500">أهلاً {member.name} • كود {member.memberCode}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <PwaInstallButton variant="compact" target="member" />
            <Link
              href="/"
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
            >
              الموقع
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-black flex items-center gap-1 cursor-pointer"
            >
              <LogOut size={14} />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-6 space-y-6">
        {/* Subscription & Dues Alerts Banner for Member */}
        {(isExpired || isExpiringSoon || remainingAmount > 0) && (
          <div className="space-y-2 print:hidden">
            {isExpired && (
              <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 py-3 text-xs font-black text-rose-800 flex flex-wrap items-center justify-between gap-2">
                <span>
                  ⛔ تنبيه مهم: اشتراكك في الجيم منتهي{latestSub?.endDate ? ` بتاريخ ${new Date(latestSub.endDate).toLocaleDateString("ar-EG")}` : ""}. برجاء التجديد من الاستقبال لاستمرار الدخول بالـ QR.
                </span>
              </div>
            )}
            {isExpiringSoon && (
              <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3 text-xs font-black text-amber-900 flex flex-wrap items-center justify-between gap-2">
                <span>
                  ⏳ تذكير موعد التجديد: متبقي {daysLeft} يوم فقط على انتهاء اشتراكك بتاريخ{" "}
                  {latestSub?.endDate ? new Date(latestSub.endDate).toLocaleDateString("ar-EG") : ""}.
                </span>
              </div>
            )}
            {remainingAmount > 0 && (
              <div className="rounded-2xl border-2 border-orange-300 bg-orange-50 px-4 py-3 text-xs font-black text-orange-900 flex flex-wrap items-center justify-between gap-2">
                <span>
                  💰 تنبيه مالي: يوجد مبلغ متبقي على اشتراكك الحالي قدره {remainingAmount} ج.م. يرجى السداد في مكتب الاستقبال.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 print:hidden">
          {[
            { id: "CARD", label: "كارت العضو والـ QR", icon: <QrCode size={15} /> },
            { id: "CAFE", label: "الكافيه والمكملات (اطلب الآن)", icon: <Coffee size={15} /> },
            { id: "INBODY", label: "قياسات InBody", icon: <Activity size={15} /> },
            { id: "WORKOUT", label: "التمرين والتغذية", icon: <Dumbbell size={15} /> },
            { id: "ATTENDANCE", label: "سجل الحضور", icon: <Calendar size={15} /> },
            {
              id: "CHAT",
              label: staffAlertsCount > 0 ? `التنبيهات والمحادثة (${staffAlertsCount})` : "التنبيهات والمحادثة",
              icon: <MessageSquare size={15} />,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-1.5 border transition cursor-pointer ${
                activeTab === t.id
                  ? isLadies
                    ? "bg-rose-600 text-white border-rose-600 shadow-sm"
                    : "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: MEMBER VIP QR CARD */}
        {activeTab === "CARD" && (
          <div className="space-y-6">
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <img src="/zee-logo.jpg" alt="ZEE" className="w-12 h-12 rounded-2xl border border-slate-200" />
                  <div>
                    <div className="text-base font-black text-slate-900">ZEE GYM • بطاقة عضوية VIP</div>
                    <div className="text-xs text-slate-500">كارت دخول شخصي ومعتمد للاستقبال والكافيه</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black border ${
                      isLadies
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : "bg-emerald-50 text-emerald-700 border-emerald-200"
                    }`}
                  >
                    {isLadies ? "قسم السيدات (LADIES)" : "قسم الرجال (MEN)"}
                  </span>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="print:hidden px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer size={14} />
                    <span>طباعة الكارت</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                {/* Member Photo & Core Identity */}
                <div className="md:col-span-7 space-y-5">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-24 h-24 rounded-3xl border-2 overflow-hidden bg-slate-100 flex items-center justify-center shrink-0 shadow-sm ${
                        isLadies ? "border-rose-300" : "border-emerald-300"
                      }`}
                    >
                      {member.photoUrl ? (
                        <img
                          src={member.photoUrl}
                          alt={member.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User size={40} className="text-slate-400" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <div className="inline-block px-2.5 py-0.5 rounded-lg bg-slate-900 text-white font-mono text-xs font-black">
                        {member.memberCode}
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900">{member.name}</h2>
                      <div className="text-xs text-slate-500 font-bold" dir="ltr">
                        {member.phone}
                      </div>
                    </div>
                  </div>

                  {/* Subscription Status Card */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-[10px] text-slate-500 font-bold">حالة الاشتراك</div>
                      <div
                        className={`text-xs font-black mt-0.5 ${
                          isFrozen
                            ? "text-sky-600"
                            : isExpired
                            ? "text-rose-600"
                            : "text-emerald-700"
                        }`}
                      >
                        {isFrozen ? "مجمّد ❄️" : isExpired ? "منتهي ⛔" : "نشط وساري ✅"}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-[10px] text-slate-500 font-bold">الباقة الحالية</div>
                      <div className="text-xs font-black text-slate-900 mt-0.5">
                        {latestSub?.plan?.name || "غير مشترك"}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-[10px] text-slate-500 font-bold">المتبقي بالأيام</div>
                      <div className={`text-xs font-black mt-0.5 ${isExpired ? "text-rose-600" : isExpiringSoon ? "text-amber-600" : "text-emerald-700"}`}>
                        {isExpired ? "منتهي (0 يوم)" : `${daysLeft} يوم`}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-[10px] text-slate-500 font-bold">تاريخ الانتهاء</div>
                      <div className="text-xs font-black text-slate-900 mt-0.5">
                        {latestSub?.endDate ? new Date(latestSub.endDate).toLocaleDateString("ar-EG") : "—"}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-[10px] text-slate-500 font-bold">المدفوع / المتبقي</div>
                      <div className="text-xs font-black text-slate-900 mt-0.5">
                        {latestSub ? (
                          remainingAmount > 0 ? (
                            <span className="text-rose-700">{latestSub.paidAmount} / باقي {remainingAmount} ج.م</span>
                          ) : (
                            <span className="text-emerald-700">{latestSub.paidAmount} ج.م (خالص)</span>
                          )
                        ) : "—"}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                      <div className="text-[10px] text-slate-500 font-bold">الدولاب / الكابتن</div>
                      <div className="text-xs font-black text-slate-900 mt-0.5">
                        {member.lockerNumber ? `#${member.lockerNumber}` : "—"} •{" "}
                        {member.assignedCoach?.name || "الطاقم"}
                      </div>
                    </div>
                  </div>

                  {/* Member Personal & Gender Schedule */}
                  <div
                    className={`rounded-2xl border p-4 space-y-2 ${
                      isLadies ? "bg-rose-50/50 border-rose-200" : "bg-emerald-50/50 border-emerald-200"
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-black text-slate-900">
                      <Clock size={15} className={isLadies ? "text-rose-600" : "text-emerald-600"} />
                      <span>مواعيد وأيام الحضور المعتمدة لك:</span>
                    </div>
                    {member.allowedSchedule && (
                      <div className="text-xs font-bold text-slate-800 bg-white rounded-xl px-3 py-2 border border-slate-200">
                        ملاحظة مواعيدك الخاصة: {member.allowedSchedule}
                      </div>
                    )}
                    <div className="space-y-1.5">
                      {scheduleForMember.map((slot, i) => (
                        <div
                          key={i}
                          className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white rounded-xl px-3 py-2 border border-slate-200/80"
                        >
                          <span className="font-bold text-slate-800">{slot.days}</span>
                          <span dir="ltr" className="font-mono font-black text-slate-900">
                            {slot.hours}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Personal QR Code Column */}
                <div className="md:col-span-5 flex flex-col items-center justify-center bg-slate-50 border border-slate-200 rounded-3xl p-6 text-center space-y-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-black text-slate-700">
                    <ShieldCheck size={16} className="text-emerald-600" />
                    <span>كود المرور الشخصي (QR)</span>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
                    {qrImgSrc ? (
                      <img src={qrImgSrc} alt={member.memberCode} className="w-48 h-48 object-contain" />
                    ) : (
                      <div className="w-48 h-48 bg-slate-100 rounded-xl animate-pulse" />
                    )}
                  </div>
                  <div className="font-mono text-sm font-black text-slate-900">{member.memberCode}</div>
                  <p className="text-[11px] text-slate-500 max-w-xs">
                    امسح هذا الكود عند موظف الاستقبال لتسجيل حضورك وعرض بيانات اشتراكك فوراً.
                  </p>
                </div>
              </div>

              <OrcaSignature compact />
            </div>
          </div>
        )}

        {/* TAB 2: INBODY */}
        {activeTab === "INBODY" && (
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Activity size={18} className="text-emerald-600" />
              <span>سجل قياسات الجسم والـ InBody</span>
            </h2>
            {inbodyRecords.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">لا توجد قياسات مسجلة بعد — اطلب قياس InBody من الكابتن.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {inbodyRecords.map((rec) => (
                  <div key={rec.id} className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                    <div className="flex justify-between text-xs font-black">
                      <span>الوزن: {rec.weight} كجم</span>
                      <span className="text-slate-500">{new Date(rec.recordedDate).toLocaleDateString("ar-EG")}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-700">
                      <div className="bg-white p-2 rounded-xl border border-slate-200">عضلات: {rec.muscleMass || "—"} كجم</div>
                      <div className="bg-white p-2 rounded-xl border border-slate-200">دهون: {rec.bodyFatPercent || "—"}%</div>
                      <div className="bg-white p-2 rounded-xl border border-slate-200">BMI: {rec.bmi || "—"}</div>
                    </div>
                    {rec.notes && <p className="text-[11px] text-slate-500">{rec.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: WORKOUT & DIET PLANS */}
        {activeTab === "WORKOUT" && (
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Dumbbell size={18} className="text-emerald-600" />
              <span>خطط التدريب والنظام الغذائي</span>
            </h2>
            {workoutPlans.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">لم يتم إضافة برنامج تدريبي مخصص لحسابك بعد.</p>
            ) : (
              <div className="space-y-4">
                {workoutPlans.map((wp) => (
                  <div key={wp.id} className="rounded-2xl bg-slate-50 border border-slate-200 p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-black text-sm text-slate-900">{wp.title}</h3>
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                        {wp.coach?.name || "كابتن ZEE GYM"}
                      </span>
                    </div>
                    {wp.workoutDetails && (
                      <div className="text-xs text-slate-700 whitespace-pre-wrap bg-white p-3 rounded-xl border border-slate-200">
                        {wp.workoutDetails}
                      </div>
                    )}
                    {wp.dietDetails && (
                      <div className="text-xs text-slate-700 whitespace-pre-wrap bg-amber-50/70 p-3 rounded-xl border border-amber-200">
                        {wp.dietDetails}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: ATTENDANCE */}
        {activeTab === "ATTENDANCE" && (
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <UserCheck size={18} className="text-emerald-600" />
              <span>سجل الحضور بالـ QR ({attendanceLogs.length} زيارة)</span>
            </h2>
            {attendanceLogs.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">لا توجد زيارات مسجلة حتى الآن.</p>
            ) : (
              <div className="space-y-2">
                {attendanceLogs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
                    <span className="font-bold text-slate-800">{log.notes || "تسجيل دخول"}</span>
                    <span className="font-mono text-slate-500">
                      {new Date(log.checkInTime).toLocaleString("ar-EG")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: CHAT */}
        {activeTab === "CHAT" && (
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <MessageSquare size={18} className="text-emerald-600" />
              <span>محادثة مباشرة مع الكابتن والاستقبال</span>
            </h2>

            <div className="h-72 overflow-y-auto space-y-2.5 bg-slate-50 border border-slate-200 rounded-2xl p-4">
              {chatMessages.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-10">ابدأ محادثة مع كابتن الصالة أو الاستقبال...</p>
              )}
              {chatMessages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.senderType === "MEMBER" ? "justify-start" : "justify-end"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs font-medium ${
                      m.senderType === "MEMBER"
                        ? "bg-emerald-600 text-white"
                        : "bg-white border border-slate-200 text-slate-800"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="اكتب سؤالك أو استفسارك هنا..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Send size={14} />
                <span>إرسال</span>
              </button>
            </form>
          </div>
        )}

        {/* TAB 6: AUTHENTICATED MEMBER CAFE & SUPPLEMENTS ORDERING */}
        {activeTab === "CAFE" && (
          <div className="space-y-6">
            {orderMsg && (
              <div
                className={`p-4 rounded-2xl text-xs font-bold border ${
                  orderMsg.ok
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                {orderMsg.text}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {cafeProducts.map((p) => {
                  const qty = orderCart.find((i) => i.product.id === p.id)?.quantity || 0;
                  return (
                    <div
                      key={p.id}
                      className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs flex flex-col justify-between"
                    >
                      <div className="h-32 bg-slate-100 relative overflow-hidden">
                        <img
                          src={p.imageUrl || "/images/hero-cafe.jpg"}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/85 text-white text-[11px] font-black">
                          {p.price} ج.م
                        </span>
                      </div>
                      <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                        <div className="text-xs font-black text-slate-900 leading-snug">{p.name}</div>
                        {qty > 0 ? (
                          <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl p-1">
                            <button
                              type="button"
                              onClick={() =>
                                setOrderCart((prev) =>
                                  prev
                                    .map((i) => (i.product.id === p.id ? { ...i, quantity: i.quantity - 1 } : i))
                                    .filter((i) => i.quantity > 0)
                                )
                              }
                              className="p-1.5 rounded-lg bg-white border border-emerald-200 cursor-pointer"
                            >
                              <Minus size={12} />
                            </button>
                            <span className="text-xs font-black text-emerald-800">{qty}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setOrderCart((prev) =>
                                  prev.map((i) => (i.product.id === p.id ? { ...i, quantity: i.quantity + 1 } : i))
                                )
                              }
                              className="p-1.5 rounded-lg bg-emerald-600 text-white cursor-pointer"
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={p.stockQuantity <= 0}
                            onClick={() => {
                              setOrderMsg(null);
                              setOrderCart((prev) => [...prev, { product: p, quantity: 1 }]);
                            }}
                            className="w-full py-2 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white text-xs font-black flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                          >
                            <ShoppingCart size={13} />
                            <span>{p.stockQuantity > 0 ? "إضافة للطلب" : "نفذ"}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="lg:col-span-4 space-y-4">
                <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 space-y-3 shadow-sm">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <ShoppingCart size={16} className="text-emerald-600" />
                    <span>سلة طلباتي من الكافيه</span>
                  </h3>
                  {orderCart.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">اختر مشروبك أو مكملك من القائمة</p>
                  ) : (
                    <>
                      <div className="space-y-2">
                        {orderCart.map((c) => (
                          <div key={c.product.id} className="flex justify-between text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                            <span className="font-bold">{c.product.name} × {c.quantity}</span>
                            <span className="font-black text-emerald-700">{c.product.price * c.quantity} ج.م</span>
                          </div>
                        ))}
                      </div>
                      <input
                        type="text"
                        placeholder="ملاحظات للكاشير (مثلاً: بدون سكر / بعد التمرين)"
                        value={orderNote}
                        onChange={(e) => setOrderNote(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs"
                      />
                      <div className="flex justify-between font-black text-sm pt-1">
                        <span>الإجمالي:</span>
                        <span className="text-emerald-700">
                          {orderCart.reduce((s, c) => s + c.product.price * c.quantity, 0)} ج.م
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch("/api/orders", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              memberId: member.id,
                              memberCode: member.memberCode,
                              phone: member.phone,
                              items: orderCart.map((c) => ({ productId: c.product.id, quantity: c.quantity })),
                              pickupNote: orderNote,
                            }),
                          });
                          const d = await res.json();
                          if (d.success) {
                            setOrderMsg({ ok: true, text: d.message });
                            setOrderCart([]);
                            setOrderNote("");
                            const refRes = await fetch(`/api/orders?memberId=${member.id}`);
                            const refData = await refRes.json();
                            if (refData.success) setMyOrders(refData.orders || []);
                          } else {
                            setOrderMsg({ ok: false, text: d.error || "فشل إرسال الطلب" });
                          }
                        }}
                        className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                      >
                        تأكيد وإرسال للكافيه الآن
                      </button>
                    </>
                  )}
                </div>

                {/* Member Previous Orders */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3 shadow-xs">
                  <h3 className="text-xs font-black text-slate-900">متابعة طلباتي ({myOrders.length})</h3>
                  {myOrders.length === 0 ? (
                    <p className="text-[11px] text-slate-400">لم تطلب من الكافيه بعد.</p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {myOrders.map((ord) => (
                        <div key={ord.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                          <div className="flex justify-between font-black">
                            <span className="font-mono">{ord.orderNumber}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] ${
                                ord.status === "COMPLETED"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : ord.status === "READY"
                                  ? "bg-amber-100 text-amber-800"
                                  : ord.status === "CANCELLED"
                                  ? "bg-rose-100 text-rose-700"
                                  : "bg-sky-100 text-sky-800"
                              }`}
                            >
                              {ord.status === "PENDING"
                                ? "تم الاستلام"
                                : ord.status === "PREPARING"
                                ? "جاري التجهيز"
                                : ord.status === "READY"
                                ? "جاهز للاستلام بالكافيه ✅"
                                : ord.status === "COMPLETED"
                                ? "تم التسليم"
                                : "ملغي"}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600">
                            {ord.items?.map((it: any) => `${it.product?.name} × ${it.quantity}`).join("، ")} —{" "}
                            <strong>{ord.total} ج.م</strong>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
