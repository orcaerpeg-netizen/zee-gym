"use client";

import React, { useEffect, useState } from "react";
import {
  Coffee,
  Pill,
  ShoppingCart,
  Plus,
  Minus,
  Receipt,
  Wallet,
  PackagePlus,
  Utensils,
  ShoppingBag,
  ArrowUpCircle,
  ArrowDownCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
  User,
  X,
} from "lucide-react";

interface PosCafeTreasuryProps {
  mode: "POS" | "TREASURY";
  staffUser: any;
  members: any[];
  onDataChanged?: () => void;
}

export default function PosCafeTreasuryTab({ mode, staffUser, members, onDataChanged }: PosCafeTreasuryProps) {
  const [products, setProducts] = useState<any[]>([]);
  const [recentSales, setRecentSales] = useState<any[]>([]);
  const [memberOrders, setMemberOrders] = useState<any[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [cart, setCart] = useState<Array<{ product: any; quantity: number }>>([]);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [checkingOut, setCheckingOut] = useState(false);
  const [handlingOrderId, setHandlingOrderId] = useState<string | null>(null);
  const [posToast, setPosToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [showAddProduct, setShowAddProduct] = useState(false);

  const showToast = (ok: boolean, text: string) => {
    setPosToast({ ok, text });
    setTimeout(() => {
      setPosToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };
  const [newProd, setNewProd] = useState({
    name: "",
    category: "DRINKS",
    price: "",
    cost: "",
    stockQuantity: "20",
    imageUrl: "",
  });

  // Treasury State
  const [txSummary, setTxSummary] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [txForm, setTxForm] = useState({
    type: "OUT",
    category: "OTHER",
    amount: "",
    description: "",
    paymentMethod: "CASH",
  });

  const loadPos = async () => {
    const [pRes, oRes] = await Promise.all([fetch("/api/pos"), fetch("/api/orders")]);
    const [pData, oData] = await Promise.all([pRes.json(), oRes.json()]);
    if (pData.success) {
      setProducts(pData.products || []);
      setRecentSales(pData.recentSales || []);
    }
    if (oData.success) {
      setMemberOrders(oData.orders || []);
    }
  };

  const loadTreasury = async () => {
    const res = await fetch("/api/treasury?limit=60");
    const data = await res.json();
    if (data.success) {
      setTxSummary(data.summary);
      setTransactions(data.transactions || []);
    }
  };

  useEffect(() => {
    loadPos();
    loadTreasury();
  }, []);

  const addToCart = (product: any) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateCartQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === id ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const cartTotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0);

  const handleCheckout = async () => {
    if (cart.length === 0 || checkingOut) return;
    setCheckingOut(true);
    const totalToPay = cartTotal;
    try {
      const res = await fetch("/api/pos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
            unitPrice: c.product.price,
          })),
          memberId: selectedMemberId || null,
          paymentMethod,
          paidAmount: totalToPay,
          cashierName: staffUser.name,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setCart([]);
        setSelectedMemberId("");
        showToast(true, `تم إتمام الفاتورة ${data.sale.saleNumber} بقيمة ${totalToPay} ج.م بنجاح`);
        await Promise.all([loadPos(), loadTreasury()]);
        onDataChanged?.();
      } else {
        showToast(false, data.error || "تعذر إتمام البيع");
      }
    } catch {
      showToast(false, "تعذر الاتصال بالخادم أثناء إتمام الفاتورة");
    } finally {
      setCheckingOut(false);
    }
  };

  const handleOrderStatus = async (orderId: string, status: string) => {
    if (handlingOrderId) return;
    setHandlingOrderId(orderId);
    try {
      const res = await fetch("/api/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          status,
          handledByName: staffUser.name,
        }),
      });
      const data = await res.json();
      if (data.success) {
        await Promise.all([loadPos(), loadTreasury()]);
        onDataChanged?.();
        showToast(true, status === "COMPLETED" ? "تم تسليم الطلب وترحيله للخزينة" : "تم تحديث حالة الطلب");
      } else {
        showToast(false, data.error || "تعذر تحديث حالة الطلب");
      }
    } catch {
      showToast(false, "تعذر الاتصال بالخادم");
    } finally {
      setHandlingOrderId(null);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newProd),
    });
    const data = await res.json();
    if (data.success) {
      setShowAddProduct(false);
      setNewProd({ name: "", category: "DRINKS", price: "", cost: "", stockQuantity: "20", imageUrl: "" });
      await loadPos();
      showToast(true, "تمت إضافة الصنف بنجاح");
    } else {
      showToast(false, data.error || "خطأ في إضافة المنتج");
    }
  };

  const handleAddTreasuryTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/treasury", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...txForm, createdBy: staffUser.name }),
    });
    const data = await res.json();
    if (data.success) {
      setTxForm({ type: "OUT", category: "OTHER", amount: "", description: "", paymentMethod: "CASH" });
      await loadTreasury();
      onDataChanged?.();
      showToast(true, "تم ترحيل حركة الخزينة بنجاح");
    } else {
      showToast(false, data.error || "فشل التسجيل");
    }
  };

  if (mode === "POS") {
    const filtered = products.filter((p) =>
      categoryFilter === "ALL" ? true : p.category === categoryFilter
    );
    const activeOrders = memberOrders.filter((o) => o.status !== "COMPLETED" && o.status !== "CANCELLED");

    return (
      <div className="space-y-6">
        {posToast && (
          <div
            className={`px-4 py-3 rounded-2xl border-2 text-xs font-black flex items-center justify-between shadow-sm ${
              posToast.ok
                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                : "bg-rose-50 border-rose-300 text-rose-700"
            }`}
          >
            <span>{posToast.text}</span>
            <button type="button" onClick={() => setPosToast(null)} className="cursor-pointer opacity-70 hover:opacity-100">
              <X size={14} />
            </button>
          </div>
        )}
        {/* Live Authenticated Member Orders Queue */}
        <div className="bg-white border-2 border-emerald-200 rounded-3xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Clock size={16} className="text-emerald-600" />
              <span>طلبات المشتركين الواردة للكافيه والمكملات ({activeOrders.length} قيد التنفيذ)</span>
            </h3>
            <button
              type="button"
              onClick={loadPos}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              title="تحديث الطلبات"
            >
              <RefreshCw size={14} />
            </button>
          </div>

          {activeOrders.length === 0 ? (
            <p className="text-xs text-slate-500 bg-slate-50 rounded-2xl p-4 text-center">
              لا توجد طلبات معلقة من المشتركين حالياً — أي طلب يرسله المتدرب من حسابه يظهر هنا فوراً!
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeOrders.map((ord) => (
                <div key={ord.id} className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center">
                        {ord.member?.photoUrl ? (
                          <img src={ord.member.photoUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <User size={16} className="text-slate-400" />
                        )}
                      </div>
                      <div>
                        <div className="font-black text-slate-900">{ord.member?.name}</div>
                        <div className="text-[10px] font-mono text-emerald-700">
                          {ord.member?.memberCode} • {ord.orderNumber}
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-black text-[10px]">
                      {ord.status === "PENDING" ? "جديد" : ord.status === "PREPARING" ? "يتجهز" : "جاهز"}
                    </span>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-2.5 space-y-1">
                    {ord.items?.map((it: any) => (
                      <div key={it.id} className="flex justify-between font-bold">
                        <span>{it.product?.name} × {it.quantity}</span>
                        <span>{it.total} ج.م</span>
                      </div>
                    ))}
                    {ord.pickupNote && (
                      <div className="text-[11px] text-amber-700 font-bold pt-1 border-t border-slate-100">
                        📝 {ord.pickupNote}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between font-black">
                    <span className="text-emerald-700 text-sm">{ord.total} ج.م</span>
                    <div className="flex gap-1.5">
                      {ord.status === "PENDING" && (
                        <button
                          type="button"
                          onClick={() => handleOrderStatus(ord.id, "PREPARING")}
                          className="px-2.5 py-1.5 rounded-lg bg-sky-600 text-white font-black cursor-pointer"
                        >
                          تجهيز
                        </button>
                      )}
                      {ord.status !== "READY" && (
                        <button
                          type="button"
                          onClick={() => handleOrderStatus(ord.id, "READY")}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500 text-white font-black cursor-pointer"
                        >
                          جاهز
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOrderStatus(ord.id, "COMPLETED")}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 size={12} />
                        <span>تسليم وتحصيل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOrderStatus(ord.id, "CANCELLED")}
                        className="px-2 py-1.5 rounded-lg bg-rose-100 text-rose-700 font-black cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Standard Cashier POS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white border border-slate-200 rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div className="flex flex-wrap gap-2">
                {[
                  { key: "ALL", label: "الكل" },
                  { key: "SUPPLEMENTS", label: "💊 المكملات" },
                  { key: "DRINKS", label: "☕ مشروبات ومياه" },
                  { key: "SNACKS", label: "🍪 بسكوت وسناكس" },
                  { key: "ACCESSORIES", label: "🧤 إكسسوارات" },
                ].map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setCategoryFilter(c.key)}
                    className={`px-3 py-2 rounded-xl text-xs font-black border cursor-pointer transition ${
                      categoryFilter === c.key
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowAddProduct(true)}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <PackagePlus size={14} />
                <span>صنف جديد</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filtered.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addToCart(p)}
                  className="bg-white border border-slate-200 hover:border-emerald-500 rounded-2xl overflow-hidden text-right shadow-xs transition cursor-pointer flex flex-col justify-between group"
                >
                  <div className="h-28 w-full bg-slate-100 overflow-hidden relative">
                    <img
                      src={p.imageUrl || "/images/hero-cafe.jpg"}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition"
                    />
                    <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-slate-900/80 text-white text-[10px] font-black">
                      {p.price} ج.م
                    </span>
                  </div>
                  <div className="p-3 space-y-1 w-full">
                    <div className="text-xs font-black text-slate-900 leading-snug">{p.name}</div>
                    <div className="text-[10px] font-bold text-slate-400">مخزون: {p.stockQuantity}</div>
                  </div>
                </button>
              ))}
            </div>

            {/* Recent Sales */}
            <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-black text-slate-900 flex items-center gap-2">
                <Receipt size={15} className="text-emerald-600" />
                <span>أحدث فواتير الكافيه والمكملات ({recentSales.length})</span>
              </h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {recentSales.map((s) => (
                  <div key={s.id} className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2">
                    <div>
                      <span className="font-mono font-black text-slate-900">{s.saleNumber}</span>
                      <span className="text-slate-500 mr-2">
                        ({s.items?.map((it: any) => `${it.product?.name}×${it.quantity}`).join("، ")})
                      </span>
                    </div>
                    <span className="font-black text-emerald-700">{s.paidAmount} ج.م</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Cart Column */}
          <div className="lg:col-span-4">
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-sm space-y-4 sticky top-20">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <ShoppingCart size={16} className="text-emerald-600" />
                  <span>كاشير الكافيه والمكملات</span>
                </h3>
                <span className="text-xs font-bold text-slate-500">{cart.length} أصناف</span>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {cart.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">اضغط على أي منتج لإضافته للفاتورة</p>
                ) : (
                  cart.map((c) => (
                    <div key={c.product.id} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs">
                      <div>
                        <div className="font-black text-slate-900">{c.product.name}</div>
                        <div className="text-[11px] text-emerald-700 font-bold">
                          {c.product.price * c.quantity} ج.م
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => updateCartQty(c.product.id, -1)} className="p-1 rounded-lg bg-white border border-slate-300 cursor-pointer">
                          <Minus size={12} />
                        </button>
                        <span className="font-black w-5 text-center">{c.quantity}</span>
                        <button type="button" onClick={() => updateCartQty(c.product.id, 1)} className="p-1 rounded-lg bg-white border border-slate-300 cursor-pointer">
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs">
                <select
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                >
                  <option value="">عميل كاش (غير مسجل)</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.memberCode})
                    </option>
                  ))}
                </select>

                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                >
                  <option value="CASH">دفع نقدي (كاش)</option>
                  <option value="CARD">فيزا / بطاقة بنكية</option>
                  <option value="WALLET">محفظة إلكترونية / إنستاباي</option>
                </select>

                <div className="flex items-center justify-between text-base font-black pt-1">
                  <span>الإجمالي المستحق:</span>
                  <span className="text-emerald-700">{cartTotal} ج.م</span>
                </div>

                <button
                  type="button"
                  disabled={cart.length === 0 || checkingOut}
                  onClick={handleCheckout}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs cursor-pointer disabled:opacity-50 transition"
                >
                  {checkingOut ? "⏳ جاري اعتماد الفاتورة..." : "اعتماد البيع والترحيل للخزينة"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Add Product Modal */}
        {showAddProduct && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4" dir="rtl">
            <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-black">إضافة منتج (مكمل / مشروب / بسكوت)</h3>
                <button type="button" onClick={() => setShowAddProduct(false)} className="p-1.5 rounded-xl bg-slate-100 cursor-pointer">
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleAddProduct} className="space-y-3 text-xs">
                <input
                  required
                  placeholder="اسم الصنف *"
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                />
                <select
                  value={newProd.category}
                  onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                >
                  <option value="SUPPLEMENTS">مكملات غذائية</option>
                  <option value="DRINKS">مشروبات ومياه وقهوة</option>
                  <option value="SNACKS">بسكوت وسناكس بروتين</option>
                  <option value="ACCESSORIES">إكسسوارات الجيم</option>
                </select>
                <input
                  placeholder="رابط الصورة (اختياري)"
                  value={newProd.imageUrl}
                  onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    type="number"
                    placeholder="سعر البيع"
                    value={newProd.price}
                    onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
                    className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
                  />
                  <input
                    type="number"
                    placeholder="التكلفة"
                    value={newProd.cost}
                    onChange={(e) => setNewProd({ ...newProd, cost: e.target.value })}
                    className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
                  />
                  <input
                    type="number"
                    placeholder="الكمية"
                    value={newProd.stockQuantity}
                    onChange={(e) => setNewProd({ ...newProd, stockQuantity: e.target.value })}
                    className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
                  />
                </div>
                <button type="submit" className="w-full py-3 rounded-xl bg-slate-900 text-white font-black cursor-pointer">
                  إضافة للمنيو والمخزون
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // TREASURY MODE
  return (
    <div className="space-y-6">
      {txSummary && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs">
            <div className="text-xs font-bold text-slate-500">إجمالي الإيرادات (الوارد)</div>
            <div className="text-2xl font-black text-emerald-700 mt-1">{txSummary.totalIn} ج.م</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs">
            <div className="text-xs font-bold text-slate-500">إجمالي المصروفات (المنصرف)</div>
            <div className="text-2xl font-black text-rose-600 mt-1">{txSummary.totalOut} ج.م</div>
          </div>
          <div className="bg-white border border-emerald-200 rounded-3xl p-5 shadow-xs">
            <div className="text-xs font-bold text-slate-500">الرصيد الصافي بالخزينة</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{txSummary.currentBalance} ج.م</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAddTreasuryTx}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-3 text-xs h-fit"
        >
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Wallet size={16} className="text-emerald-600" />
            <span>تسجيل حركة مالية (مصروف / إيراد)</span>
          </h3>
          <select
            value={txForm.type}
            onChange={(e) => setTxForm({ ...txForm, type: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
          >
            <option value="OUT">صرف / مصروفات (OUT)</option>
            <option value="IN">إيداع / إيراد إضافي (IN)</option>
          </select>
          <select
            value={txForm.category}
            onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
          >
            <option value="SALARY">رواتب المدربين والموظفين</option>
            <option value="RENT_UTILITIES">إيجار ومرافق وكهرباء</option>
            <option value="MAINTENANCE">صيانة</option>
            <option value="EQUIPMENT_PURCHASE">توريد مكملات / بضاعة</option>
            <option value="OTHER">أخرى</option>
          </select>
          <input
            required
            type="number"
            placeholder="المبلغ (ج.م)"
            value={txForm.amount}
            onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 font-bold"
          />
          <input
            required
            placeholder="بيان الحركة..."
            value={txForm.description}
            onChange={(e) => setTxForm({ ...txForm, description: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300"
          />
          <button type="submit" className="w-full py-3 rounded-xl bg-slate-900 text-white font-black cursor-pointer">
            ترحيل للخزينة
          </button>
        </form>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-black text-slate-900">سجل معاملات الخزينة</h3>
          <div className="space-y-2 max-h-[420px] overflow-y-auto">
            {transactions.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  {t.type === "IN" ? (
                    <ArrowUpCircle size={18} className="text-emerald-600 shrink-0" />
                  ) : (
                    <ArrowDownCircle size={18} className="text-rose-600 shrink-0" />
                  )}
                  <div>
                    <div className="font-black text-slate-900">{t.description}</div>
                    <div className="text-[11px] text-slate-500">
                      {t.category} • بواسطة {t.createdBy} • {new Date(t.createdAt).toLocaleString("ar-EG")}
                    </div>
                  </div>
                </div>
                <span className={`font-black ${t.type === "IN" ? "text-emerald-700" : "text-rose-600"}`}>
                  {t.type === "IN" ? "+" : "-"}
                  {t.amount} ج.م
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
