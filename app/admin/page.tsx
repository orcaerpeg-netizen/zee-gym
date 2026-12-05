"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  QrCode,
  Users,
  ShoppingCart,
  Wallet,
  Wrench,
  Award,
  Activity,
  MessageSquare,
  Settings,
  LogOut,
  Lock,
  KeyRound,
  User,
  LayoutDashboard,
  ArrowRight,
  Clock,
} from "lucide-react";
import PwaInstallButton from "@/components/PwaInstallButton";
import OrcaSignature from "@/components/OrcaSignature";
import ScannerAndMembersTab from "@/components/admin/ScannerAndMembersTab";
import PosCafeTreasuryTab from "@/components/admin/PosCafeTreasuryTab";
import OperationsAndSettingsTab from "@/components/admin/OperationsAndSettingsTab";

type TabId =
  | "DASHBOARD"
  | "SCANNER"
  | "MEMBERS"
  | "POS"
  | "TREASURY"
  | "TRAINING"
  | "EQUIPMENT"
  | "PLANS"
  | "CHAT"
  | "STAFF";

export default function AdminPortalPage() {
  const [staffUser, setStaffUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<TabId>("DASHBOARD");

  // Strict Zero-Autofill Login State
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Core Shared Data
  const [members, setMembers] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [coaches, setCoaches] = useState<any[]>([]);
  const [todayAttendanceCount, setTodayAttendanceCount] = useState(0);
  const [treasuryBalance, setTreasuryBalance] = useState(0);
  const [menSchedule, setMenSchedule] = useState<any[]>([]);
  const [womenSchedule, setWomenSchedule] = useState<any[]>([]);

  const resolveDefaultTabForRole = (role: string): TabId => {
    if (role === "CASHIER") return "POS";
    if (role === "RECEPTION") return "SCANNER";
    if (role === "COACH_MEN" || role === "COACH_WOMEN") return "TRAINING";
    return "DASHBOARD";
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem("zee_staff_session");
      if (saved) {
        const parsed = JSON.parse(saved);
        setStaffUser(parsed);
        setActiveTab(resolveDefaultTabForRole(parsed.role));
      }
    } catch {}
  }, []);

  const loadCoreData = async (currentStaff: any) => {
    if (!currentStaff) return;
    try {
      const [mRes, pRes, uRes, aRes, tRes, sRes] = await Promise.all([
        fetch("/api/members"),
        fetch("/api/plans"),
        fetch(`/api/auth/users?requester=${encodeURIComponent(currentStaff.username)}`),
        fetch("/api/attendance?limit=5"),
        fetch("/api/treasury?limit=5"),
        fetch("/api/settings"),
      ]);
      const [mData, pData, uData, aData, tData, sData] = await Promise.all([
        mRes.json(),
        pRes.json(),
        uRes.json(),
        aRes.json(),
        tRes.json(),
        sRes.json(),
      ]);
      if (mData.success) setMembers(mData.members || []);
      if (pData.success) setPlans(pData.plans || []);
      if (uData.success) {
        setCoaches((uData.users || []).filter((u: any) => u.role.startsWith("COACH")));
      }
      if (aData.success) setTodayAttendanceCount(aData.totalToday || 0);
      if (tData.success) setTreasuryBalance(tData.summary?.currentBalance || 0);
      if (sData.success) {
        setMenSchedule(sData.menScheduleList || []);
        setWomenSchedule(sData.womenScheduleList || []);
      }
    } catch {}
  };

  useEffect(() => {
    if (staffUser) loadCoreData(staffUser);
  }, [staffUser]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, pin }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setStaffUser(data.user);
        setActiveTab(resolveDefaultTabForRole(data.user.role));
        localStorage.setItem("zee_staff_session", JSON.stringify(data.user));
        setUsername("");
        setPassword("");
        setPin("");
      } else {
        setLoginError(data.error || "بيانات الدخول غير صحيحة");
      }
    } catch {
      setLoginError("تعذر الاتصال بالخادم");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("zee_staff_session");
    setStaffUser(null);
  };

  // ZERO-AUTOFILL BRIGHT WHITE LOGIN SCREEN
  if (!staffUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6" dir="rtl">
        <div className="max-w-md w-full mx-auto my-auto space-y-5">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-700"
            >
              <ArrowRight size={15} />
              <span>العودة للموقع</span>
            </Link>
            <PwaInstallButton variant="compact" target="admin" />
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-7 sm:p-8 shadow-xl space-y-5">
            <div className="text-center space-y-2">
              <img
                src="/zee-logo.jpg"
                alt="ZEE GYM"
                className="w-16 h-16 rounded-2xl border border-slate-200 mx-auto object-cover shadow-xs"
              />
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black">
                <ShieldCheck size={13} />
                <span>بوابة الإدارة والطاقم المحمية</span>
              </div>
              <h1 className="text-xl font-black text-slate-900">لوحة تحكم ZEE GYM التنفيذية</h1>
              <p className="text-xs text-slate-500">
                سجل الدخول باسم المستخدم وكلمة المرور ورمز الـ PIN السري (بدون ملء تلقائي للأمان)
              </p>
            </div>

            {loginError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} autoComplete="off" className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">اسم المستخدم</label>
                <div className="relative">
                  <input
                    type="text"
                    name="zee_staff_u"
                    required
                    autoComplete="off"
                    readOnly
                    onFocus={(e) => e.currentTarget.removeAttribute("readOnly")}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="أدخل اسم المستخدم..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm font-bold focus:outline-none focus:border-emerald-600"
                  />
                  <User size={15} className="absolute left-3 top-3 text-slate-400" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">كلمة المرور</label>
                <div className="relative">
                  <input
                    type="password"
                    name="zee_staff_p"
                    required
                    autoComplete="new-password"
                    readOnly
                    onFocus={(e) => e.currentTarget.removeAttribute("readOnly")}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="أدخل كلمة المرور..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
                  />
                  <Lock size={15} className="absolute left-3 top-3 text-slate-400" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">رمز التحقق (PIN)</label>
                <div className="relative">
                  <input
                    type="password"
                    name="zee_staff_pin"
                    required
                    inputMode="numeric"
                    autoComplete="off"
                    readOnly
                    onFocus={(e) => e.currentTarget.removeAttribute("readOnly")}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm font-mono tracking-widest focus:outline-none focus:border-emerald-600"
                  />
                  <KeyRound size={15} className="absolute left-3 top-3 text-slate-400" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-emerald-700 text-white font-black text-sm transition cursor-pointer disabled:opacity-60"
              >
                {loginLoading ? "جاري التحقق..." : "تسجيل الدخول للوحة الإدارة"}
              </button>
            </form>
          </div>
        </div>

        <OrcaSignature compact className="mt-6" />
      </div>
    );
  }

  // Role-based visible tabs
  const role = staffUser.role;
  const allTabs: Array<{ id: TabId; label: string; icon: React.ReactNode; roles: string[] }> = [
    { id: "DASHBOARD", label: "النظرة التنفيذية", icon: <LayoutDashboard size={15} />, roles: ["OWNER", "MANAGER"] },
    { id: "SCANNER", label: "ماسح QR والحضور", icon: <QrCode size={15} />, roles: ["OWNER", "MANAGER", "RECEPTION"] },
    { id: "MEMBERS", label: "الأعضاء والكروت", icon: <Users size={15} />, roles: ["OWNER", "MANAGER", "RECEPTION", "COACH_MEN", "COACH_WOMEN"] },
    { id: "POS", label: "كافيه ومكملات POS", icon: <ShoppingCart size={15} />, roles: ["OWNER", "MANAGER", "CASHIER", "RECEPTION"] },
    { id: "TREASURY", label: "الخزينة والحسابات", icon: <Wallet size={15} />, roles: ["OWNER", "MANAGER", "CASHIER"] },
    { id: "TRAINING", label: "InBody والتمارين", icon: <Activity size={15} />, roles: ["OWNER", "MANAGER", "COACH_MEN", "COACH_WOMEN"] },
    { id: "EQUIPMENT", label: "الأجهزة والإهلاك", icon: <Wrench size={15} />, roles: ["OWNER", "MANAGER"] },
    { id: "PLANS", label: "الباقات وطلبات التجربة", icon: <Award size={15} />, roles: ["OWNER", "MANAGER", "RECEPTION"] },
    { id: "CHAT", label: "محادثات الأعضاء", icon: <MessageSquare size={15} />, roles: ["OWNER", "MANAGER", "RECEPTION", "COACH_MEN", "COACH_WOMEN"] },
    { id: "STAFF", label: "المواعيد والطاقم", icon: <Settings size={15} />, roles: ["OWNER", "MANAGER"] },
  ];

  const visibleTabs = allTabs.filter((t) => t.roles.includes(role));
  const menCount = members.filter((m) => m.gender === "MALE").length;
  const womenCount = members.filter((m) => m.gender === "FEMALE").length;

  const subAlerts = members.reduce(
    (acc, m) => {
      const sub = m.subscriptions?.[0];
      if (!sub) return acc;
      const daysLeft = Math.ceil(
        (new Date(sub.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
      if (sub.status === "EXPIRED" || daysLeft <= 0) {
        acc.expired += 1;
        acc.items.push({ member: m, sub, kind: "EXPIRED", daysLeft });
      } else if (daysLeft <= 5 && sub.status === "ACTIVE") {
        acc.expiringSoon += 1;
        acc.items.push({ member: m, sub, kind: "EXPIRING", daysLeft });
      }
      if ((sub.remainingAmount || 0) > 0) {
        acc.duesCount += 1;
        acc.totalDues += Number(sub.remainingAmount) || 0;
        if (daysLeft > 5 && sub.status === "ACTIVE") {
          acc.items.push({ member: m, sub, kind: "DUE", daysLeft });
        }
      }
      return acc;
    },
    { expired: 0, expiringSoon: 0, duesCount: 0, totalDues: 0, items: [] as Array<any> }
  );
  const totalAlertCount = subAlerts.expired + subAlerts.expiringSoon + subAlerts.duesCount;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between" dir="rtl">
      <div>
        {/* Executive Top Bar */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src="/zee-logo.jpg" alt="ZEE GYM" className="w-10 h-10 rounded-xl border border-slate-200" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-sm sm:text-base text-slate-900">ZEE GYM • الإدارة</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black">
                    {staffUser.name}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">صلاحية: {staffUser.role}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <PwaInstallButton variant="compact" target="admin" />
              <Link
                href="/card"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-black text-emerald-800 inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <QrCode size={14} />
                <span>الكارت الذكي</span>
              </Link>
              <Link
                href="/"
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 shrink-0 whitespace-nowrap"
              >
                الموقع العام
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-black inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
              >
                <LogOut size={14} />
                <span>خروج</span>
              </button>
            </div>
          </div>

          {/* Role Tab Bar */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-3 flex flex-wrap gap-1.5">
            {visibleTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 border transition cursor-pointer ${
                  activeTab === t.id
                    ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {t.icon}
                <span>{t.id === "MEMBERS" ? "الأعضاء والاشتراكات" : t.label}</span>
                {t.id === "MEMBERS" && totalAlertCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black leading-none">
                    {totalAlertCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </header>

        {/* Active Panel Body */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {activeTab === "DASHBOARD" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs">
                  <div className="text-xs font-bold text-slate-500">إجمالي المشتركين</div>
                  <div className="text-2xl font-black text-slate-900 mt-1">{members.length}</div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    رجال: {menCount} • سيدات: {womenCount}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs">
                  <div className="text-xs font-bold text-slate-500">حضور اليوم بالـ QR</div>
                  <div className="text-2xl font-black text-emerald-700 mt-1">{todayAttendanceCount}</div>
                  <div className="text-[11px] text-slate-500 mt-1">تم فحص اشتراكاتهم</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs">
                  <div className="text-xs font-bold text-slate-500">صافي رصيد الخزينة</div>
                  <div className="text-2xl font-black text-sky-700 mt-1">{treasuryBalance} ج.م</div>
                  <div className="text-[11px] text-slate-500 mt-1">الاشتراكات والكافيه والمكملات</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs">
                  <div className="text-xs font-bold text-slate-500">الباقات الفعالة</div>
                  <div className="text-2xl font-black text-amber-600 mt-1">{plans.length}</div>
                  <div className="text-[11px] text-slate-500 mt-1">رجال وسيدات و VIP</div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
                  <h3 className="text-sm font-black flex items-center gap-2 text-emerald-800">
                    <Clock size={16} />
                    <span>مواعيد الرجال الحالية</span>
                  </h3>
                  {menSchedule.map((s, i) => (
                    <div key={i} className="flex justify-between text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                      <span className="font-bold">{s.days}</span>
                      <span dir="ltr" className="font-mono font-bold text-emerald-700">{s.hours}</span>
                    </div>
                  ))}
                </div>
                <div className="bg-white border border-rose-200 rounded-3xl p-5 space-y-3">
                  <h3 className="text-sm font-black flex items-center gap-2 text-rose-800">
                    <Clock size={16} />
                    <span>مواعيد السيدات الحالية</span>
                  </h3>
                  {womenSchedule.map((s, i) => (
                    <div key={i} className="flex justify-between text-xs bg-rose-50/40 p-3 rounded-xl border border-rose-100">
                      <span className="font-bold">{s.days}</span>
                      <span dir="ltr" className="font-mono font-bold text-rose-700">{s.hours}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Subscription Expiry & Dues Alert Center */}
              <div className="bg-white border-2 border-amber-200 rounded-3xl p-5 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      🔔 مركز تنبيهات الاشتراكات والتحصيل المالي
                    </h3>
                    <p className="text-[11px] text-slate-500 font-bold">
                      قريب الانتهاء (≤ 5 أيام): {subAlerts.expiringSoon} • منتهي: {subAlerts.expired} • متبقي تحصيل: {subAlerts.duesCount} عضو ({subAlerts.totalDues} ج.م)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("MEMBERS")}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black cursor-pointer transition"
                  >
                    إدارة الاشتراكات والتحصيل وتنبيه الأعضاء
                  </button>
                </div>

                {subAlerts.items.length === 0 ? (
                  <div className="text-xs text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 rounded-2xl p-3">
                    ✅ جميع اشتراكات المشتركين سارية ومسددة بالكامل حالياً.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {subAlerts.items.slice(0, 6).map(({ member, sub, kind, daysLeft }: any) => (
                      <div
                        key={member.id}
                        className="p-3 rounded-2xl bg-amber-50/60 border border-amber-200 text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-black text-slate-900">
                            {member.name}{" "}
                            <span className="font-mono text-[10px] text-slate-500">({member.memberCode})</span>
                          </div>
                          <div className="text-[11px] font-bold text-amber-800">
                            {kind === "EXPIRED"
                              ? `⛔ منتهي منذ ${Math.abs(daysLeft)} يوم`
                              : kind === "EXPIRING"
                              ? `⏳ ينتهي خلال ${daysLeft} يوم`
                              : `💰 متبقي تحصيل: ${sub.remainingAmount} ج.م`}
                            {sub.remainingAmount > 0 && kind !== "DUE" ? ` • متبقي ${sub.remainingAmount} ج.م` : ""}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab("MEMBERS")}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[10px] font-black shrink-0 cursor-pointer"
                        >
                          تحصيل/تجديد
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {(activeTab === "SCANNER" || activeTab === "MEMBERS") && (
            <ScannerAndMembersTab
              mode={activeTab}
              staffUser={staffUser}
              plans={plans}
              coaches={coaches}
              onDataChanged={() => loadCoreData(staffUser)}
            />
          )}

          {(activeTab === "POS" || activeTab === "TREASURY") && (
            <PosCafeTreasuryTab
              mode={activeTab}
              staffUser={staffUser}
              members={members}
              onDataChanged={() => loadCoreData(staffUser)}
            />
          )}

          {(activeTab === "EQUIPMENT" ||
            activeTab === "PLANS" ||
            activeTab === "TRAINING" ||
            activeTab === "CHAT" ||
            activeTab === "STAFF") && (
            <OperationsAndSettingsTab
              mode={activeTab}
              staffUser={staffUser}
              members={members}
              plans={plans}
              onRefreshCore={() => loadCoreData(staffUser)}
            />
          )}
        </main>
      </div>

      <footer className="py-5 px-4 border-t border-slate-200 bg-white mt-8">
        <OrcaSignature compact />
      </footer>
    </div>
  );
}
