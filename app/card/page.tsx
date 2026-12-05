"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Printer,
  ArrowRight,
  QrCode,
  Smartphone,
  Monitor,
  Clock,
  Coffee,
  Pill,
  MapPin,
  Download,
  UserCheck,
} from "lucide-react";
import OrcaSignature from "@/components/OrcaSignature";
import PwaInstallButton from "@/components/PwaInstallButton";

export default function GymSmartCardPage() {
  const defaultOrigin = (process.env.NEXT_PUBLIC_APP_URL || "https://zee-gym-ten.vercel.app").replace(/\/+$/, "");
  const [origin, setOrigin] = useState(defaultOrigin);
  const [landingQr, setLandingQr] = useState("");
  const [memberQr, setMemberQr] = useState("");
  const [menSchedule, setMenSchedule] = useState<Array<{ days: string; hours: string; note?: string }>>([]);
  const [womenSchedule, setWomenSchedule] = useState<Array<{ days: string; hours: string; note?: string }>>([]);
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    const currentOrigin = typeof window !== "undefined" ? window.location.origin : defaultOrigin;
    setOrigin(currentOrigin);

    Promise.all([
      QRCode.toDataURL(`${currentOrigin}/?source=qr-card`, {
        width: 300,
        margin: 1,
        color: { dark: "#0f172a", light: "#ffffff" },
      }),
      QRCode.toDataURL(`${currentOrigin}/member?source=qr-card`, {
        width: 300,
        margin: 1,
        color: { dark: "#059669", light: "#ffffff" },
      }),
    ]).then(([lQr, mQr]) => {
      setLandingQr(lQr);
      setMemberQr(mQr);
    });

    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setSettings(d.settings);
          setMenSchedule(d.menScheduleList || []);
          setWomenSchedule(d.womenScheduleList || []);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6" dir="rtl">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Action Bar (Hidden in Print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs print:hidden">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
            >
              <ArrowRight size={15} />
              <span>العودة للموقع</span>
            </Link>
            <div>
              <h1 className="text-sm sm:text-base font-black text-slate-900">
                بطاقة وباركود ZEE GYM الرسمية (QR & App Card)
              </h1>
              <p className="text-[11px] text-slate-500">
                جاهزة للطباعة والوضع على كاونتر الاستقبال أو إرسالها للمشتركين
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <PwaInstallButton variant="compact" target="landing" customLabel="تثبيت التطبيق" />
            <a
              href="/api/desktop-installer?target=admin"
              download="Install-ZeeGym-Admin.bat"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold transition"
            >
              <Monitor size={14} />
              <span>أيقونة الإدارة (.bat)</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition shadow-sm cursor-pointer"
            >
              <Printer size={15} />
              <span>طباعة البوستر / الكارت</span>
            </button>
          </div>
        </div>

        {/* Printable Architectural Card */}
        <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 sm:p-10 shadow-xl print:shadow-none print:border-slate-300 space-y-8">
          {/* Card Header */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100 pb-6">
            <div className="flex items-center gap-4">
              <img
                src="/zee-logo.jpg"
                alt="ZEE GYM"
                className="w-20 h-20 rounded-2xl border border-slate-200 object-cover shadow-sm"
              />
              <div className="text-center sm:text-right">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-black mb-1.5">
                  <span>ZEE GYM VIP FITNESS CLUB</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                  نادي ZEE GYM • زي جيم
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 font-semibold mt-0.5">
                  نظام صالات منفصل للرجال والسيدات • ركن المكملات الغذائية • كافيه الرياضيين
                </p>
              </div>
            </div>

            <div className="flex flex-col items-center sm:items-end gap-1.5 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                <MapPin size={14} className="text-emerald-600" />
                {settings?.address || "8 شارع ولي العهد - حدائق القبة - القاهرة"}
              </span>
              <span className="font-mono font-black text-emerald-700" dir="ltr">
                📞 {settings?.phone || "01041497911"}
              </span>
              <span className="text-[11px] text-slate-400 font-mono" dir="ltr">
                {origin}
              </span>
            </div>
          </div>

          {/* Two QR Codes Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-slate-50 border border-slate-200 p-6 flex flex-col items-center text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-white text-[11px] font-black">
                <Smartphone size={13} />
                <span>الموقع وتثبيت التطبيق (PWA)</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                {landingQr ? (
                  <img src={landingQr} alt="ZEE GYM QR" className="w-48 h-48 object-contain" />
                ) : (
                  <div className="w-48 h-48 bg-slate-100 animate-pulse rounded-xl" />
                )}
              </div>
              <h3 className="text-sm font-black text-slate-900">امسح الكود لتصفح الموقع وتنزيل التطبيق</h3>
              <p className="text-xs text-slate-500 leading-relaxed max-w-xs">
                يفتح الموقع، جدول مواعيد الرجال والسيدات، منيو الكافيه والمكملات، ويوفر زر تثبيت مباشر للأندرويد والآيفون.
              </p>
            </div>

            <div className="rounded-3xl bg-emerald-50/50 border border-emerald-200 p-6 flex flex-col items-center text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-black">
                <UserCheck size={13} />
                <span>بوابة وكارت العضوية والـ QR</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-sm">
                {memberQr ? (
                  <img src={memberQr} alt="Member Portal QR" className="w-48 h-48 object-contain" />
                ) : (
                  <div className="w-48 h-48 bg-slate-100 animate-pulse rounded-xl" />
                )}
              </div>
              <h3 className="text-sm font-black text-emerald-950">امسح لفتح كارتك الشخصي بالصورة</h3>
              <p className="text-xs text-emerald-800/80 leading-relaxed max-w-xs">
                لكل مشترك كود QR خاص يظهر صورته الشخصية، تفاصيل اشتراكه، أيامه المسموحة، وبرنامجه التدريبي.
              </p>
            </div>
          </div>

          {/* Schedules Overview on Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
              <div className="flex items-center gap-2 font-black text-sm text-slate-900">
                <Clock size={16} className="text-emerald-600" />
                <span>مواعيد وأيام الرجال (MEN)</span>
              </div>
              {menSchedule.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                  <span className="font-bold text-slate-800">{item.days}</span>
                  <span className="font-mono font-bold text-emerald-700" dir="ltr">{item.hours}</span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4 space-y-2">
              <div className="flex items-center gap-2 font-black text-sm text-rose-900">
                <Clock size={16} className="text-rose-600" />
                <span>مواعيد وأيام السيدات (LADIES)</span>
              </div>
              {womenSchedule.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs bg-white rounded-xl px-3 py-2 border border-rose-100">
                  <span className="font-bold text-slate-800">{item.days}</span>
                  <span className="font-mono font-bold text-rose-600" dir="ltr">{item.hours}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Facilities strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-center gap-2 text-xs font-extrabold text-slate-800">
              <QrCode size={16} className="text-emerald-600" />
              <span>دخول ذكي بالـ QR وصورة العضو</span>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-center gap-2 text-xs font-extrabold text-slate-800">
              <Pill size={16} className="text-sky-600" />
              <span>ركن مكملات رياضية أصلية 100%</span>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-center gap-2 text-xs font-extrabold text-slate-800">
              <Coffee size={16} className="text-amber-600" />
              <span>كافيه ومشروبات وسناكس صحية</span>
            </div>
          </div>

          {/* Direct Download Links row */}
          <div className="flex flex-wrap items-center justify-center gap-3 print:hidden">
            <a
              href="/api/desktop-installer?target=member"
              download="Install-ZeeGym-Member.bat"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black hover:bg-emerald-100 transition"
            >
              <Download size={14} />
              <span>تنزيل أيقونة كارت العضو للكمبيوتر</span>
            </a>
            <Link
              href="/member"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-black hover:bg-emerald-700 transition"
            >
              <span>دخول بوابة المشتركين</span>
            </Link>
          </div>

          <OrcaSignature />
        </div>
      </div>
    </div>
  );
}
