"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  BarChart3,
  Download,
  IndianRupee,
  MessageCircle,
  Moon,
  Package,
  Plus,
  RefreshCw,
  Search,
  Store,
  Sun,
  TrendingUp,
  Truck,
  Upload,
  Users,
} from "lucide-react";
import { useKiranaStore } from "@/lib/store";
import { inventoryToCsv, parseInventoryCsv } from "@/lib/csv";
import { VoiceBar } from "@/components/VoiceBar";
import { Modals } from "@/components/Modals";
import { ReportsCharts } from "@/components/ReportsCharts";

type Tab = "counter" | "inventory" | "suppliers" | "reports";

function daysBetween(dateA: string, dateB: string) {
  const ms = new Date(dateB).getTime() - new Date(dateA).getTime();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

export default function HomePage() {
  const [tab, setTab] = useState<Tab>("counter");
  const [invSearch, setInvSearch] = useState("");
  const [aliasTarget, setAliasTarget] = useState<string | null>(null);
  const [aliasText, setAliasText] = useState("");

  const storeName = useKiranaStore((s) => s.storeName);
  const language = useKiranaStore((s) => s.language);
  const setLanguage = useKiranaStore((s) => s.setLanguage);
  const theme = useKiranaStore((s) => s.theme);
  const toggleTheme = useKiranaStore((s) => s.toggleTheme);
  const customers = useKiranaStore((s) => s.customers);
  const inventory = useKiranaStore((s) => s.inventory);
  const suppliers = useKiranaStore((s) => s.suppliers);
  const transactions = useKiranaStore((s) => s.transactions);
  const teachAlias = useKiranaStore((s) => s.teachAlias);
  const importInventoryItems = useKiranaStore((s) => s.importInventoryItems);
  const resetDemoData = useKiranaStore((s) => s.resetDemoData);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  function handleExportCsv() {
    const csv = inventoryToCsv(inventory);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kiranavoice-inventory-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseInventoryCsv(text);
    importInventoryItems(parsed);
    e.target.value = "";
  }

  const today = useSyncExternalStore(
    () => () => {},
    () => new Date().toISOString().slice(0, 10),
    () => "2026-11-26"
  );

  const stats = useMemo(() => {
    const todayTxns = transactions.filter((t) =>
      t.timestamp.startsWith(today)
    );
    const cash = todayTxns
      .filter((t) => t.type === "SALE_CASH")
      .reduce((s, t) => s + t.totalAmount, 0);
    const upi = todayTxns
      .filter((t) => t.type === "SALE_UPI" || t.type === "PAYMENT_RECEIVED")
      .reduce((s, t) => s + t.totalAmount, 0);
    const udhaar = todayTxns
      .filter((t) => t.type === "SALE_UDHAAR")
      .reduce((s, t) => s + t.totalAmount, 0);
    const expense = todayTxns
      .filter((t) => t.type === "EXPENSE")
      .reduce((s, t) => s + t.totalAmount, 0);
    const netProfit = todayTxns.reduce((s, t) => s + t.netProfit, 0);
    const gallaCash = Math.max(0, cash - expense);
    const totalSales = cash + upi + udhaar;

    return { cash, upi, udhaar, expense, netProfit, gallaCash, totalSales };
  }, [transactions, today]);

  const urgentAlerts = useMemo(() => {
    const lowStock = inventory.filter(
      (i) => i.stockQty <= i.lowStockThreshold
    );
    const expiringSoon = inventory.filter((i) => {
      if (!i.expiryDate) return false;
      const d = daysBetween(today, i.expiryDate);
      return d <= 10;
    });
    const deadStock = inventory.filter((i) => {
      const d = daysBetween(i.lastSoldDate, today);
      return d >= 45;
    });
    return { lowStock, expiringSoon, deadStock };
  }, [inventory, today]);

  const sortedCustomers = useMemo(
    () => [...customers].sort((a, b) => b.totalUdhaar - a.totalUdhaar),
    [customers]
  );

  const filteredInventory = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    if (!q) return inventory;
    return inventory.filter(
      (i) =>
        i.canonicalName.toLowerCase().includes(q) ||
        i.aliases.some((a) => a.toLowerCase().includes(q))
    );
  }, [inventory, invSearch]);

  const dailySoldItems = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; unit: string; total: number }>();
    for (const txn of transactions) {
      if (!txn.timestamp.startsWith(today)) continue;
      if (
        txn.type !== "SALE_CASH" &&
        txn.type !== "SALE_UPI" &&
        txn.type !== "SALE_UDHAAR"
      )
        continue;
      for (const item of txn.items) {
        const prev = map.get(item.name);
        if (prev) {
          prev.qty += item.qty;
          prev.total += item.total;
        } else {
          map.set(item.name, {
            name: item.name,
            qty: item.qty,
            unit: item.unit,
            total: item.total,
          });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [transactions, today]);

  return (
    <div
      className={
        theme === "dark"
          ? "dark min-h-screen bg-slate-950 text-slate-100 pb-36 transition-colors"
          : "min-h-screen bg-[#f4f6f9] text-slate-900 pb-36 transition-colors"
      }
    >
      <Modals />

      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur-md text-white border-b border-white/10 shadow-sm">
        <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
                <Store className="w-4 h-4 text-emerald-400" />
              </div>
              <h1 className="text-base font-bold tracking-tight truncate">{storeName}</h1>
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <div className="inline-flex rounded-full bg-slate-900 p-0.5 border border-white/10">
                <button
                  type="button"
                  onClick={() => setLanguage("hi-IN")}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    language === "hi-IN"
                      ? "bg-emerald-500 text-slate-950 shadow-sm"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Hinglish
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("te-IN")}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    language === "te-IN"
                      ? "bg-emerald-500 text-slate-950 shadow-sm"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  తెలుగు (TS)
                </button>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:text-amber-200 px-2 py-0.5 rounded-full bg-white/5 hover:bg-white/10 transition cursor-pointer"
                title={theme === "dark" ? "Switch to Morning mode" : "Switch to Night mode"}
                aria-label={theme === "dark" ? "Switch to Morning mode" : "Switch to Night mode"}
              >
                {theme === "dark" ? (
                  <>
                    <Sun className="w-3 h-3" />
                    Morning
                  </>
                ) : (
                  <>
                    <Moon className="w-3 h-3" />
                    Night
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white px-2 py-0.5 rounded-full hover:bg-white/5 transition cursor-pointer"
                title="Reset demo data"
              >
                <RefreshCw className="w-3 h-3" />
                Reset
              </button>
            </div>
          </div>

          <div className="text-right shrink-0 bg-gradient-to-br from-emerald-500/20 to-slate-900 px-3.5 py-2 rounded-2xl border border-emerald-500/30">
            <p className="text-[10px] uppercase tracking-wider text-emerald-300/80 font-bold">
              Live Galla
            </p>
            <p className="text-lg font-extrabold text-emerald-400 leading-tight tabular-nums">
              ₹{stats.gallaCash}
            </p>
          </div>
        </div>

        {/* Quick-Filter Tabs */}
        <nav className="max-w-xl mx-auto px-3 pb-2.5 grid grid-cols-4 gap-1.5">
          {(
            [
              { id: "counter", label: "Counter", icon: IndianRupee },
              { id: "inventory", label: "Inventory", icon: Package },
              { id: "suppliers", label: "Suppliers", icon: Truck },
              { id: "reports", label: "Reports", icon: BarChart3 },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[40px] py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === id
                  ? "bg-emerald-500 text-slate-950 shadow-sm"
                  : "bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="max-w-xl mx-auto px-3 py-4 space-y-4">
        {tab === "counter" && (
          <>
            {/* Voice Prompt Hint Pill */}
            <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950 text-white px-4 py-3 shadow-sm border border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  {language === "te-IN" ? "Say in Telangana Telugu" : "Say in Hinglish"}
                </p>
                <p className="text-xs text-slate-200 truncate mt-0.5">
                  {language === "te-IN"
                    ? '"Lakshmi Garu khata lo rendu kilo sakkara, oka litre noone raasko"'
                    : '"Ramesh ke khate mein 2 kilo chini aur 1 litre tel likh do"'}
                </p>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                Voice Ready
              </span>
            </div>

            {/* 4 Summary Cards */}
            <div className="grid grid-cols-2 gap-3">
              {/* Card 1: Today's Sales Split */}
              <div className="rounded-2xl bg-white p-3.5 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.06)] space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Today&apos;s Sales
                </p>
                <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
                  ₹{stats.totalSales}
                </p>
                <div className="text-xs space-y-1 text-slate-600 pt-1 border-t border-slate-100">
                  <div className="flex justify-between">
                    <span>Cash</span>
                    <span className="font-bold text-slate-900 tabular-nums">₹{stats.cash}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>UPI</span>
                    <span className="font-bold text-emerald-700 tabular-nums">₹{stats.upi}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Udhaar</span>
                    <span className="font-bold text-rose-600 tabular-nums">₹{stats.udhaar}</span>
                  </div>
                </div>
              </div>

              {/* Card 4: Net Profit */}
              <div className="rounded-2xl bg-white p-3.5 border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.06)] space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                  Net Profit
                </p>
                <p
                  className={`text-2xl font-extrabold tabular-nums ${
                    stats.netProfit >= 0 ? "text-emerald-700" : "text-rose-600"
                  }`}
                >
                  ₹{stats.netProfit}
                </p>
                <div className="text-xs space-y-1 text-slate-600 pt-1 border-t border-slate-100">
                  <div className="flex justify-between">
                    <span>Galla Expense</span>
                    <span className="font-bold text-rose-600 tabular-nums">₹{stats.expense}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Udhaar Due</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      ₹{customers.reduce((s, c) => s + c.totalUdhaar, 0)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 3: Urgent Alerts */}
            {(urgentAlerts.expiringSoon.length > 0 ||
              urgentAlerts.lowStock.length > 0) && (
              <section className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 space-y-2">
                <h2 className="text-sm font-bold text-amber-950 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Urgent Alerts ({urgentAlerts.expiringSoon.length} Expiry ·{" "}
                  {urgentAlerts.lowStock.length} Low Stock)
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {urgentAlerts.expiringSoon.map((item) => {
                    const days = daysBetween(today, item.expiryDate!);
                    return (
                      <span
                        key={`exp-${item.skuId}`}
                        className="text-xs px-2.5 py-1 rounded-lg bg-rose-100 text-rose-900 font-semibold border border-rose-200"
                      >
                        {item.canonicalName}:{" "}
                        {days <= 0 ? "Expired!" : `Exp in ${days}d`}
                      </span>
                    );
                  })}
                  {urgentAlerts.lowStock.map((item) => (
                    <span
                      key={`low-${item.skuId}`}
                      className="text-xs px-2.5 py-1 rounded-lg bg-amber-100 text-amber-950 font-semibold border border-amber-300"
                    >
                      {item.canonicalName}: Only {item.stockQty} {item.unitType}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Card 2: Customer Khata Receivables */}
            <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-600" />
                  Customer Khata (Udhaar)
                </h2>
                <span className="text-xs font-semibold text-slate-500">
                  Tap WhatsApp to remind
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {sortedCustomers.map((c) => {
                  const initials = c.name
                    .split(/\s+/)
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  const waText = encodeURIComponent(
                    `Namaste ${c.name} ji, ${storeName} par aapka total udhaar ₹${c.totalUdhaar} baaki hai. Kripya UPI ya cash se jama kar dein.`
                  );
                  return (
                    <div
                      key={c.id}
                      className="py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-700 shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-base font-bold text-slate-900 truncate">
                            {c.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            ••••{c.phone.slice(-4)} · Last: {c.lastTxnDate}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-base font-extrabold tabular-nums ${
                            c.totalUdhaar > 0
                              ? "text-rose-600"
                              : "text-emerald-600"
                          }`}
                        >
                          ₹{c.totalUdhaar}
                        </span>
                        {c.totalUdhaar > 0 && (
                          <a
                            href={`https://wa.me/91${c.phone}?text=${waText}`}
                            target="_blank"
                            rel="noreferrer"
                            className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 flex items-center justify-center transition"
                            aria-label={`Send WhatsApp reminder to ${c.name}`}
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Recent Activity */}
            <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-2.5">
              <h2 className="text-base font-bold text-slate-900">
                Recent Counter Log
              </h2>
              <div className="space-y-2">
                {transactions.slice(0, 6).map((t) => (
                  <div
                    key={t.id}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {t.type.replace("_", " ")}
                        {t.customerName ? ` · ${t.customerName}` : ""}
                        {t.supplierName ? ` · ${t.supplierName}` : ""}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {t.items.length > 0
                          ? t.items
                              .map((i) => `${i.qty} ${i.unit} ${i.name}`)
                              .join(", ")
                          : t.note || "Counter entry"}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-slate-900 shrink-0">
                      ₹{t.totalAmount}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === "inventory" && (
          <section className="space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  placeholder="Search item or alias (chini, tel, sakkara)..."
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-slate-800 shrink-0"
                title="Download inventory CSV"
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-50 shrink-0"
                title="Import products from CSV"
              >
                <Upload className="w-3.5 h-3.5" />
                Import
              </button>
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleImportCsv}
                className="hidden"
              />
            </div>

            <div className="space-y-2.5">
              {filteredInventory.map((item) => {
                const margin = item.sellingPrice - item.costPrice;
                const expDays = item.expiryDate
                  ? daysBetween(today, item.expiryDate)
                  : null;
                return (
                  <div
                    key={item.skuId}
                    className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-base font-bold text-slate-900">
                          {item.canonicalName}
                        </p>
                        <p className="text-xs text-slate-500">
                          Aliases: {item.aliases.join(", ")}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 ${
                          item.stockQty <= item.lowStockThreshold
                            ? "bg-amber-100 text-amber-900"
                            : "bg-slate-100 text-slate-800"
                        }`}
                      >
                        {item.stockQty} {item.unitType}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1 border-t border-slate-100">
                      <span>
                        Cost <strong>₹{item.costPrice}</strong> · MRP{" "}
                        <strong>₹{item.mrp}</strong> · Sell{" "}
                        <strong className="text-emerald-700">
                          ₹{item.sellingPrice}
                        </strong>{" "}
                        (+₹{margin.toFixed(1)})
                      </span>

                      <div className="flex items-center gap-2">
                        {expDays !== null && expDays <= 15 && (
                          <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-semibold">
                            Exp: {item.expiryDate}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setAliasTarget(
                              aliasTarget === item.skuId ? null : item.skuId
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                        >
                          <Plus className="w-3 h-3" />
                          Teach Name
                        </button>
                      </div>
                    </div>

                    {aliasTarget === item.skuId && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          teachAlias(item.skuId, aliasText);
                          setAliasText("");
                          setAliasTarget(null);
                        }}
                        className="flex gap-2 pt-1"
                      >
                        <input
                          type="text"
                          value={aliasText}
                          onChange={(e) => setAliasText(e.target.value)}
                          placeholder="Add local word (e.g. panchadara)"
                          className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold"
                        >
                          Save
                        </button>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {tab === "suppliers" && (
          <section className="space-y-3">
            {suppliers.map((sup) => {
              const lowItems = inventory.filter(
                (i) => i.supplierId === sup.id && i.stockQty <= i.lowStockThreshold
              );
              const allSupItems = inventory.filter((i) => i.supplierId === sup.id);
              const reorderList =
                lowItems.length > 0 ? lowItems : allSupItems.slice(0, 3);
              const waMsg = encodeURIComponent(
                `Namaste ${sup.name}, ${storeName} ke liye order bhejna hai:\n` +
                  reorderList
                    .map((i) => `- ${i.canonicalName} (Current stock: ${i.stockQty} ${i.unitType})`)
                    .join("\n")
              );

              return (
                <div
                  key={sup.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {sup.name}
                      </h3>
                      <p className="text-xs text-slate-500">+{sup.phone}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-extrabold text-amber-700">
                        ₹{sup.payableDue}
                      </p>
                      <p className="text-[11px] text-slate-500">Payable Due</p>
                    </div>
                  </div>

                  {lowItems.length > 0 && (
                    <div className="text-xs text-amber-900 bg-amber-50 rounded-xl p-2.5 border border-amber-200">
                      <strong>Low stock from {sup.name}:</strong>{" "}
                      {lowItems.map((i) => i.canonicalName).join(", ")}
                    </div>
                  )}

                  <a
                    href={`https://wa.me/${sup.phone}?text=${waMsg}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-emerald-700"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Send WhatsApp Reorder List
                  </a>
                </div>
              );
            })}
          </section>
        )}

        {tab === "reports" && (
          <section className="space-y-4">
            <ReportsCharts
              inventory={inventory}
              transactions={transactions}
              today={today}
              deadStockCount={urgentAlerts.deadStock.length}
              deadStockValue={Math.round(
                urgentAlerts.deadStock.reduce(
                  (s, i) => s + i.costPrice * i.stockQty,
                  0
                )
              )}
              lowStockCount={urgentAlerts.lowStock.length}
              expiringSoonCount={urgentAlerts.expiringSoon.length}
            />

            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-2.5">
              <h2 className="text-base font-bold text-slate-900">
                Today&apos;s Sold Items
              </h2>
              {dailySoldItems.length === 0 ? (
                <p className="text-sm text-slate-500">No items sold yet today.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {dailySoldItems.map((item) => (
                    <div
                      key={item.name}
                      className="py-2 flex items-center justify-between text-sm"
                    >
                      <span className="font-medium text-slate-800">
                        {item.name} ({item.qty} {item.unit})
                      </span>
                      <span className="font-bold text-slate-900">
                        ₹{item.total}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-2.5">
              <h2 className="text-base font-bold text-slate-900">
                45-Day Dead Stock (Stop Reordering)
              </h2>
              {urgentAlerts.deadStock.length === 0 ? (
                <p className="text-sm text-slate-500">No dead stock detected.</p>
              ) : (
                <div className="space-y-2">
                  {urgentAlerts.deadStock.map((item) => (
                    <div
                      key={item.skuId}
                      className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between text-sm"
                    >
                      <div>
                        <p className="font-bold text-rose-950">
                          {item.canonicalName}
                        </p>
                        <p className="text-xs text-rose-700">
                          Last sold: {item.lastSoldDate} · Stuck capital: ₹
                          {item.costPrice * item.stockQty}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-rose-800">
                        {item.stockQty} {item.unitType}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      <VoiceBar />
    </div>
  );
}
