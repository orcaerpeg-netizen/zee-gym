"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Dumbbell,
  QrCode,
  Clock,
  Coffee,
  Pill,
  Sparkles,
  Shield,
  Users,
  CheckCircle2,
  Phone,
  MapPin,
  Send,
  ShoppingBag,
  ShoppingCart,
  Plus,
  Minus,
  ExternalLink,
  Award,
  ArrowLeft,
  Monitor,
  Lock,
  X,
  UserCheck,
  Utensils,
} from "lucide-react";
import PwaInstallButton from "@/components/PwaInstallButton";
import OrcaSignature from "@/components/OrcaSignature";

interface ScheduleSlot {
  days: string;
  hours: string;
  note?: string;
}

interface PlanItem {
  id: string;
  name: string;
  category: string;
  durationDays: number;
  sessionsCount: number;
  price: number;
  features: string[];
  maxFreezeDays: number;
}

interface ProductItem {
  id: string;
  code: string;
  name: string;
  category: string;
  price: number;
  stockQuantity: number;
  imageUrl?: string | null;
  isActive: boolean;
}

export default function ZeeGymLandingPage() {
  const [activeGender, setActiveGender] = useState<"MEN" | "WOMEN">("MEN");
  const [productFilter, setProductFilter] = useState<string>("ALL");
  const [planFilter, setPlanFilter] = useState<string>("ALL");

  const [settings, setSettings] = useState<any>(null);
  const [menSchedule, setMenSchedule] = useState<ScheduleSlot[]>([]);
  const [womenSchedule, setWomenSchedule] = useState<ScheduleSlot[]>([]);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);

  // Logged-in Member Session for Authenticated Cafe Orders
  const [memberSession, setMemberSession] = useState<any>(null);
  const [cart, setCart] = useState<Array<{ product: ProductItem; quantity: number }>>([]);
  const [showCartModal, setShowCartModal] = useState(false);
  const [pickupNote, setPickupNote] = useState("");
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderFeedback, setOrderFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Inline Member Login Modal inside Cart (Strict Anti-Spam Order Gate)
  const [loginPhone, setLoginPhone] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Lead form
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadGender, setLeadGender] = useState<"MALE" | "FEMALE">("MALE");
  const [leadInterest, setLeadInterest] = useState("بناء الأجسام واللياقة");
  const [leadLoading, setLeadLoading] = useState(false);
  const [leadFeedback, setLeadFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("zee_member_session");
      if (saved) setMemberSession(JSON.parse(saved));
    } catch {}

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

    fetch("/api/plans")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setPlans(d.plans || []);
      })
      .catch(() => {});

    fetch("/api/pos")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setProducts(d.products || []);
      })
      .catch(() => {});
  }, []);

  const addToCart = (prod: ProductItem) => {
    if (prod.stockQuantity <= 0) return;
    setOrderFeedback(null);
    setCart((prev) => {
      const found = prev.find((i) => i.product.id === prod.id);
      if (found) {
        return prev.map((i) =>
          i.product.id === prod.id ? { ...i, quantity: Math.min(prod.stockQuantity, i.quantity + 1) } : i
        );
      }
      return [...prev, { product: prod, quantity: 1 }];
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const cartTotal = cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const cartItemsCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const handleMemberOrderLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/auth/member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "LOGIN_PASSWORD", phone: loginPhone, password: loginPassword }),
      });
      const data = await res.json();
      if (data.success && data.member) {
        setMemberSession(data.member);
        localStorage.setItem("zee_member_session", JSON.stringify(data.member));
        setLoginPhone("");
        setLoginPassword("");
      } else {
        setLoginError(data.error || "بيانات العضوية غير صحيحة");
      }
    } catch {
      setLoginError("تعذر الاتصال بالخادم");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSubmitMemberOrder = async () => {
    if (!memberSession || cart.length === 0) return;
    setOrderSubmitting(true);
    setOrderFeedback(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: memberSession.id,
          memberCode: memberSession.memberCode,
          phone: memberSession.phone,
          items: cart.map((c) => ({ productId: c.product.id, quantity: c.quantity })),
          pickupNote,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setOrderFeedback({ ok: true, msg: data.message });
        setCart([]);
        setPickupNote("");
      } else {
        setOrderFeedback({ ok: false, msg: data.error || "تعذر إرسال الطلب" });
      }
    } catch {
      setOrderFeedback({ ok: false, msg: "حدث خطأ أثناء إرسال الطلب" });
    } finally {
      setOrderSubmitting(false);
    }
  };

  const handleTrialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadLoading(true);
    setLeadFeedback(null);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: leadName,
          phone: leadPhone,
          gender: leadGender,
          interest: leadInterest,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setLeadFeedback({ ok: true, msg: data.message });
        setLeadName("");
        setLeadPhone("");
      } else {
        setLeadFeedback({ ok: false, msg: data.error || "تعذر إرسال الطلب" });
      }
    } catch {
      setLeadFeedback({ ok: false, msg: "حدث خطأ في الاتصال، حاول مرة أخرى" });
    } finally {
      setLeadLoading(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    if (productFilter === "ALL") return true;
    return p.category === productFilter;
  });

  const filteredPlans = plans.filter((pl) => {
    if (planFilter === "ALL") return true;
    return pl.category === planFilter;
  });

  const categoryBadge = (cat: string) => {
    switch (cat) {
      case "SUPPLEMENTS":
        return { label: "مكملات", cls: "bg-sky-600 text-white", icon: <Pill size={12} /> };
      case "DRINKS":
        return { label: "كافيه ومشروبات", cls: "bg-amber-600 text-white", icon: <Coffee size={12} /> };
      case "SNACKS":
        return { label: "سناكس", cls: "bg-orange-600 text-white", icon: <Utensils size={12} /> };
      default:
        return { label: "إكسسوارات", cls: "bg-emerald-600 text-white", icon: <ShoppingBag size={12} /> };
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900" dir="rtl">
      {/* Compact Clean White Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-lg border-b border-slate-200/80 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/zee-logo.jpg"
              alt="ZEE GYM"
              className="w-11 h-11 rounded-xl border border-slate-200 object-contain bg-white p-0.5 shadow-xs"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-black text-lg tracking-tight text-slate-900">ZEE GYM</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                  VIP CLUB
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-bold hidden sm:block">
                8 شارع ولي العهد • حدائق القبة
              </p>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-extrabold text-slate-600">
            <a href="#schedule" className="hover:text-emerald-700 transition">المواعيد</a>
            <a href="#cafe-supplements" className="hover:text-emerald-700 transition">الكافيه والمكملات</a>
            <a href="#plans" className="hover:text-emerald-700 transition">الباقات</a>
            <a href="#trial" className="hover:text-emerald-700 transition">احجز تجربتك</a>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            {cartItemsCount > 0 && (
              <button
                type="button"
                onClick={() => setShowCartModal(true)}
                className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black shadow-xs cursor-pointer transition shrink-0"
              >
                <ShoppingCart size={14} />
                <span>طلباتي ({cartItemsCount})</span>
              </button>
            )}
            <PwaInstallButton variant="compact" target="landing" />
            <Link
              href="/member"
              className="inline-flex items-center gap-1.5 py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition shrink-0"
            >
              <QrCode size={14} />
              <span>{memberSession ? memberSession.name.split(" ")[0] : "كارت العضو"}</span>
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black shadow-xs transition shrink-0"
            >
              <Shield size={14} />
              <span>الإدارة</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Visual-First High-Impact Gym Hero */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200/80 py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Concise Punchy Text Side */}
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black">
              <Dumbbell size={14} className="text-emerald-600" />
              <span>حدائق القبة • للرجال والسيدات</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 leading-[1.18]">
              اصنع قوتك في{" "}
              <span className="zee-gradient-text">ZEE GYM</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 font-semibold leading-relaxed">
              صالات حديد وكارديو مجهزة بأعلى مستوى بمواعيد مستقلة للرجال والسيدات، كارت عضوية QR شخصي، وبار متكامل للمكملات الغذائية والقهوة والمشروبات الصحية.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href="#trial"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm shadow-lg shadow-emerald-600/20 transition"
              >
                <span>احجز حصة مجانية</span>
                <ArrowLeft size={16} />
              </a>
              <a
                href="#cafe-supplements"
                className="inline-flex items-center gap-2 px-4 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs sm:text-sm transition"
              >
                <Coffee size={15} className="text-amber-400" />
                <span>منيو الكافيه والمكملات</span>
              </a>
              <a
                href={`tel:${settings?.phone || "01041497911"}`}
                className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-black text-xs transition"
              >
                <Phone size={14} className="text-emerald-600" />
                <span dir="ltr">{settings?.phone || "01041497911"}</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-500 font-bold">
              <a
                href={
                  settings?.googleMapsUrl ||
                  "https://www.bing.com/maps/default.aspx?v=2&where1=8%20Wali%20El%20Ahd%20St.%2C%20Cairo%2C%20Egypt%2C%2011256"
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-emerald-700 transition"
              >
                <MapPin size={15} className="text-rose-600" />
                <span>8 شارع ولي العهد - حدائق القبة - القاهرة</span>
              </a>
            </div>
          </div>

          {/* High-Impact Architectural Photo Bento Showcase */}
          <div className="lg:col-span-7 grid grid-cols-12 gap-3 sm:gap-4">
            {/* Main Wide Weight Hall Photo */}
            <div className="col-span-12 sm:col-span-7 relative rounded-3xl overflow-hidden border border-slate-200 shadow-lg group h-64 sm:h-[380px]">
              <img
                src="/images/hero-weights.jpg"
                alt="ZEE GYM Weight Hall"
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
              <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-white/95 text-slate-900 text-[11px] font-black shadow-sm flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>صالة الحديد والأوزان الحرة</span>
              </div>
              <div className="absolute bottom-4 right-4 left-4 text-white">
                <div className="text-sm sm:text-base font-black">تجهيز عالمي وإضاءة عصرية</div>
                <div className="text-[11px] text-slate-200">مواعيد مخصصة للرجال والسيدات بخصوصية تامة</div>
              </div>
            </div>

            {/* Stacked Side Photos */}
            <div className="col-span-12 sm:col-span-5 grid grid-cols-2 sm:grid-cols-1 gap-3 sm:gap-4">
              <div className="relative rounded-3xl overflow-hidden border border-slate-200 shadow-md group h-40 sm:h-[182px]">
                <img
                  src="/images/hero-cafe.jpg"
                  alt="ZEE GYM Cafe & Supplements"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                <div className="absolute bottom-3 right-3 left-3 text-white">
                  <div className="text-xs font-black flex items-center gap-1">
                    <Coffee size={13} className="text-amber-400" />
                    <span>ركن المكملات والكافيه</span>
                  </div>
                  <div className="text-[10px] text-slate-200">بروتين، إسبريسو، وسناكس صحية</div>
                </div>
              </div>

              <div className="relative rounded-3xl overflow-hidden border border-slate-200 shadow-md group h-40 sm:h-[182px]">
                <img
                  src="/images/hero-dumbbells.jpg"
                  alt="ZEE GYM Dumbbells & Fitness"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                <div className="absolute bottom-3 right-3 left-3 text-white">
                  <div className="text-xs font-black flex items-center gap-1">
                    <QrCode size={13} className="text-emerald-400" />
                    <span>كارت QR شخصي بالصورة</span>
                  </div>
                  <div className="text-[10px] text-slate-200">دخول ذكي ومتابعة InBody</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sleek Single-Focus Schedule Section (Zero Duplication!) */}
      <section id="schedule" className="py-12 max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-black mb-2">
              <Clock size={13} />
              مواعيد العمل والتدريب
            </span>
            <h2 className="text-2xl font-black text-slate-900">اختر القسم لعرض الأيام والساعات</h2>
          </div>

          {/* Clean Toggle */}
          <div className="inline-grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveGender("MEN")}
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
                activeGender === "MEN"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              🏋️ قسم الرجال (MEN)
            </button>
            <button
              type="button"
              onClick={() => setActiveGender("WOMEN")}
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
                activeGender === "WOMEN"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              ✨ قسم السيدات (LADIES)
            </button>
          </div>
        </div>

        <div
          className={`bg-white border-2 rounded-3xl p-5 sm:p-6 shadow-sm space-y-3 ${
            activeGender === "MEN" ? "border-emerald-200" : "border-rose-200"
          }`}
        >
          {(activeGender === "MEN" ? menSchedule : womenSchedule).map((slot, idx) => (
            <div
              key={idx}
              className={`rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3 ${
                activeGender === "MEN"
                  ? "bg-emerald-50/40 border-emerald-100"
                  : "bg-rose-50/40 border-rose-100"
              }`}
            >
              <div>
                <div className="text-sm font-black text-slate-900">{slot.days}</div>
                {slot.note && <div className="text-xs text-slate-500 mt-0.5">{slot.note}</div>}
              </div>
              <span
                dir="ltr"
                className={`font-mono text-xs sm:text-sm font-black px-3.5 py-1.5 rounded-xl bg-white border ${
                  activeGender === "MEN"
                    ? "text-emerald-700 border-emerald-200"
                    : "text-rose-700 border-rose-200"
                }`}
              >
                {slot.hours}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Photo-Rich Supplements Store & ZEE Cafe Corner + Authenticated Member Order */}
      <section id="cafe-supplements" className="py-12 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-black">
                  <Coffee size={14} />
                  ركن المكملات وكافيه ZEE GYM
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-black">
                  <Lock size={11} />
                  الطلب متاح للمشتركين المسجلين فقط
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                اطلب مشروبك أو مكملك يجهز لك في الكافيه!
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: "ALL", label: "الكل" },
                { key: "SUPPLEMENTS", label: "💊 المكملات" },
                { key: "DRINKS", label: "☕ مشروبات ومياه" },
                { key: "SNACKS", label: "🍪 بسكوت وسناكس" },
                { key: "ACCESSORIES", label: "🧤 إكسسوارات" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setProductFilter(t.key)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                    productFilter === t.key
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredProducts.map((product) => {
              const badge = categoryBadge(product.category);
              const inCartQty = cart.find((c) => c.product.id === product.id)?.quantity || 0;

              return (
                <div
                  key={product.id}
                  className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl hover:border-emerald-300 transition flex flex-col justify-between group"
                >
                  {/* Crisp Product Photo */}
                  <div className="relative h-44 bg-slate-100 overflow-hidden">
                    <img
                      src={product.imageUrl || "/images/hero-cafe.jpg"}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute top-3 right-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black shadow-sm ${badge.cls}`}
                      >
                        {badge.icon}
                        <span>{badge.label}</span>
                      </span>
                    </div>
                    <div className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-lg bg-slate-900/85 text-white text-xs font-black backdrop-blur-xs">
                      {product.price} ج.م
                    </div>
                  </div>

                  {/* Product Details & Authenticated Order Button */}
                  <div className="p-4 flex flex-col justify-between gap-3 flex-1">
                    <div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mb-1">
                        <span>{product.code}</span>
                        <span className={product.stockQuantity > 0 ? "text-emerald-700 font-sans font-bold" : "text-rose-600 font-sans font-bold"}>
                          {product.stockQuantity > 0 ? "متوفر الآن" : "غير متوفر"}
                        </span>
                      </div>
                      <h3 className="text-sm font-black text-slate-900 leading-snug">{product.name}</h3>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      {inCartQty > 0 ? (
                        <div className="flex items-center justify-between w-full bg-emerald-50 border border-emerald-200 rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => updateCartQty(product.id, -1)}
                            className="w-8 h-8 rounded-lg bg-white border border-emerald-200 flex items-center justify-center text-slate-700 cursor-pointer"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="text-xs font-black text-emerald-900">{inCartQty} في السلة</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(product.id, 1)}
                            className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center cursor-pointer"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={product.stockQuantity <= 0}
                          onClick={() => addToCart(product)}
                          className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-40"
                        >
                          <ShoppingCart size={14} />
                          <span>أضف للطلب</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Floating/Inline Order Bar when Cart has items */}
          {cartItemsCount > 0 && (
            <div className="rounded-3xl bg-slate-900 text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <ShoppingCart size={22} />
                </div>
                <div>
                  <div className="text-sm font-black">
                    سلتك جاهزة: {cartItemsCount} أصناف — الإجمالي {cartTotal} ج.م
                  </div>
                  <div className="text-xs text-slate-300">
                    {memberSession
                      ? `مربوط بحساب العضو: ${memberSession.name} (${memberSession.memberCode})`
                      : "يجب تسجيل دخولك كمشترك لتأكيد وإرسال الطلب للكافيه"}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCartModal(true)}
                className="px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs sm:text-sm cursor-pointer transition"
              >
                {memberSession ? "مراجعة وتأكيد الطلب الآن" : "سجل دخولك وأرسل الطلب"}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Subscription Plans */}
      <section id="plans" className="py-12 max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-xs font-black">
              <Award size={14} />
              العضويات والباقات
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">باقات الاشتراك في ZEE GYM</h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { key: "ALL", label: "الكل" },
              { key: "MEN", label: "رجال" },
              { key: "WOMEN", label: "سيدات" },
              { key: "VIP_PT", label: "تدريب شخصي VIP" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setPlanFilter(tab.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                  planFilter === tab.key
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredPlans.map((plan) => (
            <div
              key={plan.id}
              className={`zee-card zee-card-hover rounded-3xl p-6 flex flex-col justify-between gap-5 ${
                plan.category === "WOMEN"
                  ? "border-t-4 border-t-rose-500"
                  : plan.category === "VIP_PT"
                  ? "border-t-4 border-t-amber-500"
                  : "border-t-4 border-t-emerald-600"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {plan.category === "WOMEN"
                      ? "سيدات فقط"
                      : plan.category === "MEN"
                      ? "رجال"
                      : plan.category === "VIP_PT"
                      ? "VIP PT"
                      : "شاملة"}
                  </span>
                  <span className="text-xs font-bold text-slate-500">{plan.durationDays} يوم</span>
                </div>

                <h3 className="text-lg font-black text-slate-900">{plan.name}</h3>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black text-slate-900">{plan.price}</span>
                  <span className="text-xs font-bold text-slate-500">ج.م</span>
                </div>

                <ul className="space-y-2 pt-2 border-t border-slate-100">
                  {plan.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 font-medium">
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href="#trial"
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-black text-xs text-center transition"
              >
                اشترك الآن
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Free Trial Lead Section */}
      <section id="trial" className="py-12 bg-white border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-5">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              احجز حصة تمرين تجريبية مجانية في ZEE GYM
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              سجل بياناتك وهيتواصل معاك فريق الاستقبال لتحديد أنسب موعد وتجهيز كارت العضو والـ QR الخاص بك.
            </p>

            <PwaInstallButton variant="banner" target="landing" />

            <div className="flex flex-wrap gap-2.5 pt-1">
              <a
                href={settings?.facebookUrl || "https://www.facebook.com/ZEEGYM1/"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-black hover:bg-blue-100 transition"
              >
                <ExternalLink size={14} />
                <span>فيسبوك ZEEGYM1</span>
              </a>
              <a
                href={settings?.instagramUrl || "https://www.instagram.com/zeegym1"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-black hover:bg-rose-100 transition"
              >
                <ExternalLink size={14} />
                <span>إنستجرام @zeegym1</span>
              </a>
              <Link
                href="/card"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 text-xs font-black hover:bg-slate-200 transition"
              >
                <QrCode size={14} />
                <span>كارت وباركود الجيم</span>
              </Link>
              <a
                href="/api/desktop-installer?target=admin"
                download="Install-ZeeGym-Admin.bat"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 text-xs font-black hover:bg-slate-200 transition"
              >
                <Monitor size={14} />
                <span>أيقونة الكمبيوتر</span>
              </a>
            </div>
          </div>

          <form
            onSubmit={handleTrialSubmit}
            className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4"
          >
            <h3 className="text-lg font-black text-slate-900">استمارة الحجز السريع</h3>

            {leadFeedback && (
              <div
                className={`p-3.5 rounded-2xl text-xs font-bold border ${
                  leadFeedback.ok
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                {leadFeedback.msg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder="الاسم بالكامل"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
              />
              <input
                type="tel"
                required
                dir="ltr"
                value={leadPhone}
                onChange={(e) => setLeadPhone(e.target.value)}
                placeholder="رقم الموبايل / واتساب"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-right focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={leadGender}
                onChange={(e) => setLeadGender(e.target.value as "MALE" | "FEMALE")}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-bold"
              >
                <option value="MALE">قسم الرجال</option>
                <option value="FEMALE">قسم السيدات</option>
              </select>
              <select
                value={leadInterest}
                onChange={(e) => setLeadInterest(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-bold"
              >
                <option value="بناء الأجسام واللياقة">بناء الأجسام واللياقة</option>
                <option value="تخسيس ونحت قوام">تخسيس ونحت قوام</option>
                <option value="تدريب شخصي VIP PT">تدريب شخصي VIP PT</option>
                <option value="اشتراك سيدات شامل">اشتراك سيدات شامل</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={leadLoading}
              className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-emerald-700 text-white font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
            >
              <Send size={16} />
              <span>{leadLoading ? "جاري تسجيل طلبك..." : "تأكيد حجز اليوم التجريبي"}</span>
            </button>
          </form>
        </div>
      </section>

      {/* Authenticated Cafe & Supplements Order Checkout Modal */}
      {showCartModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <ShoppingCart size={18} className="text-emerald-600" />
                <span>طلب أوردر من كافيه ومكملات ZEE GYM</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowCartModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {orderFeedback && (
              <div
                className={`p-3.5 rounded-2xl text-xs font-bold border ${
                  orderFeedback.ok
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                {orderFeedback.msg}
              </div>
            )}

            {/* Cart Items List */}
            {cart.length > 0 && (
              <div className="space-y-2">
                {cart.map((c) => (
                  <div key={c.product.id} className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={c.product.imageUrl || "/images/hero-cafe.jpg"}
                        alt=""
                        className="w-10 h-10 rounded-xl object-cover border border-slate-200"
                      />
                      <div>
                        <div className="font-black text-slate-900">{c.product.name}</div>
                        <div className="text-[11px] font-bold text-emerald-700">
                          {c.product.price * c.quantity} ج.م
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => updateCartQty(c.product.id, -1)} className="p-1.5 rounded-lg bg-white border border-slate-300 cursor-pointer">
                        <Minus size={12} />
                      </button>
                      <span className="font-black w-5 text-center">{c.quantity}</span>
                      <button type="button" onClick={() => updateCartQty(c.product.id, 1)} className="p-1.5 rounded-lg bg-white border border-slate-300 cursor-pointer">
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                ))}
                <div className="flex justify-between font-black text-sm pt-2 border-t border-slate-100">
                  <span>إجمالي الطلب:</span>
                  <span className="text-emerald-700">{cartTotal} ج.م (الدفع عند الاستلام بالكافيه)</span>
                </div>
              </div>
            )}

            {/* Strict Auth Gate */}
            {!memberSession ? (
              <form onSubmit={handleMemberOrderLogin} autoComplete="off" className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black text-amber-900">
                  <Lock size={15} />
                  <span>الطلب حصري لأعضاء ZEE GYM فقط — سجل دخولك لتأكيد الطلب</span>
                </div>
                {loginError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                    {loginError}
                  </div>
                )}
                <input
                  required
                  type="tel"
                  dir="ltr"
                  placeholder="رقم موبايل العضوية (010...)"
                  value={loginPhone}
                  onChange={(e) => setLoginPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs text-right font-bold"
                />
                <input
                  required
                  type="password"
                  placeholder="كلمة مرور العضو"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-bold"
                />
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-black cursor-pointer"
                >
                  {loginLoading ? "جاري التحقق..." : "تأكيد حساب المشترك"}
                </button>
              </form>
            ) : (
              cart.length > 0 && (
                <div className="space-y-3 pt-1">
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                    <span className="font-black text-emerald-900 flex items-center gap-1.5">
                      <UserCheck size={15} />
                      {memberSession.name} ({memberSession.memberCode})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        localStorage.removeItem("zee_member_session");
                        setMemberSession(null);
                      }}
                      className="text-rose-600 font-bold hover:underline cursor-pointer"
                    >
                      تبديل الحساب
                    </button>
                  </div>

                  <input
                    type="text"
                    placeholder="ملاحظات للكافيه (مثال: قهوة مظبوط، استلام بعد 10 دقائق)"
                    value={pickupNote}
                    onChange={(e) => setPickupNote(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs"
                  />

                  <button
                    type="button"
                    disabled={orderSubmitting}
                    onClick={handleSubmitMemberOrder}
                    className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm cursor-pointer disabled:opacity-60"
                  >
                    {orderSubmitting ? "جاري إرسال الطلب للكافيه..." : "إرسال الطلب للكاشير والكافيه فوراً"}
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Footer + Official Orca Signature */}
      <footer className="bg-slate-100 border-t border-slate-200 py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
            <div className="flex items-center gap-3">
              <img src="/zee-logo.jpg" alt="ZEE GYM" className="w-10 h-10 rounded-xl border border-slate-300 bg-white p-0.5" />
              <div>
                <div className="font-black text-slate-900">ZEE GYM • زي جيم الرياضي</div>
                <div className="text-[11px] text-slate-500">
                  {settings?.address || "8 شارع ولي العهد - حدائق القبة - القاهرة"} •{" "}
                  <span dir="ltr" className="font-bold text-emerald-700">
                    {settings?.phone || "01041497911"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 font-bold">
              <Link href="/member" className="hover:text-emerald-700">بوابة العضو وكارت QR</Link>
              <Link href="/card" className="hover:text-emerald-700">كارت وباركود الجيم</Link>
              <Link href="/admin" className="hover:text-emerald-700">لوحة تحكم الإدارة</Link>
            </div>
          </div>

          <OrcaSignature />
        </div>
      </footer>
    </div>
  );
}
