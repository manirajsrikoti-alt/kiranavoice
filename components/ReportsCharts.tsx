"use client";

import { useMemo, useState } from "react";
import { InventoryItem, Transaction } from "@/lib/types";

interface ReportsChartsProps {
  inventory: InventoryItem[];
  transactions: Transaction[];
  today: string;
  deadStockCount: number;
  deadStockValue: number;
  lowStockCount: number;
  expiringSoonCount: number;
}

export function ReportsCharts({
  inventory,
  transactions,
  today,
  deadStockCount,
  deadStockValue,
  lowStockCount,
  expiringSoonCount,
}: ReportsChartsProps) {
  const [activeSlice, setActiveSlice] = useState<string | null>(null);

  const salesMix = useMemo(() => {
    let cash = 0;
    let upi = 0;
    let udhaar = 0;
    let profit = 0;
    for (const t of transactions) {
      if (t.type === "SALE_CASH") cash += t.totalAmount;
      else if (t.type === "SALE_UPI" || t.type === "PAYMENT_RECEIVED")
        upi += t.totalAmount;
      else if (t.type === "SALE_UDHAAR") udhaar += t.totalAmount;
      profit += t.netProfit;
    }
    const total = cash + upi + udhaar;
    return { cash, upi, udhaar, total, profit };
  }, [transactions]);

  const topItems = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; total: number; unit: string }>();
    for (const t of transactions) {
      if (
        t.type !== "SALE_CASH" &&
        t.type !== "SALE_UPI" &&
        t.type !== "SALE_UDHAAR"
      )
        continue;
      for (const item of t.items) {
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
    return Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [transactions]);

  const topMarginSkus = useMemo(() => {
    return [...inventory]
      .filter((i) => i.sellingPrice > 0)
      .map((i) => ({
        name: i.canonicalName,
        marginRs: Number((i.sellingPrice - i.costPrice).toFixed(1)),
        marginPct: Math.round(
          ((i.sellingPrice - i.costPrice) / i.sellingPrice) * 100
        ),
      }))
      .sort((a, b) => b.marginPct - a.marginPct)
      .slice(0, 6);
  }, [inventory]);

  const inventoryCostValue = useMemo(
    () =>
      Math.round(
        inventory.reduce((s, i) => s + i.costPrice * i.stockQty, 0)
      ),
    [inventory]
  );

  // Donut SVG geometry (r = 52, circumference = 2 * pi * 52 ≈ 326.73)
  const R = 52;
  const C = 2 * Math.PI * R;
  const slices = [
    { label: "Cash", value: salesMix.cash, color: "#0f172a", bg: "bg-slate-900" },
    { label: "UPI", value: salesMix.upi, color: "#10b981", bg: "bg-emerald-500" },
    { label: "Udhaar", value: salesMix.udhaar, color: "#f43f5e", bg: "bg-rose-500" },
  ];

  const totalForDonut = salesMix.total || 1;
  const segments = slices.reduce<
    Array<{
      label: string;
      value: number;
      color: string;
      bg: string;
      pct: number;
      dash: number;
      offset: number;
    }>
  >((acc, s) => {
    const pct = Math.round((s.value / totalForDonut) * 100);
    const dash = (s.value / totalForDonut) * C;
    const prevUsed = acc.reduce((sum, item) => sum + item.dash, 0);
    acc.push({ ...s, pct, dash, offset: -prevUsed });
    return acc;
  }, []);

  const maxItemRev = topItems[0]?.total || 1;
  const healthyCount = Math.max(
    0,
    inventory.length - lowStockCount - expiringSoonCount
  );
  const totalSkus = inventory.length || 1;

  return (
    <div className="space-y-4">
      {/* Power BI Style Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 border-t-4 border-t-slate-900 p-3 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Total Revenue
          </p>
          <p className="text-xl font-extrabold text-slate-900 mt-0.5">
            ₹{salesMix.total}
          </p>
          <p className="text-[11px] text-slate-500">
            {transactions.length} total entries · {today}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 border-t-4 border-t-emerald-500 p-3 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Net Margin
          </p>
          <p
            className={`text-xl font-extrabold mt-0.5 ${
              salesMix.profit >= 0 ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            ₹{salesMix.profit}
          </p>
          <p className="text-[11px] text-slate-500">
            {salesMix.total > 0
              ? `${Math.round((salesMix.profit / salesMix.total) * 100)}% of sales`
              : "0% margin"}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 border-t-4 border-t-sky-500 p-3 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Stock Value (Cost)
          </p>
          <p className="text-xl font-extrabold text-slate-900 mt-0.5">
            ₹{inventoryCostValue.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-slate-500">{inventory.length} active SKUs</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 border-t-4 border-t-rose-500 p-3 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Dead-Stock Capital
          </p>
          <p className="text-xl font-extrabold text-rose-700 mt-0.5">
            ₹{deadStockValue.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-slate-500">
            {deadStockCount} items &gt;45d unsold
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Chart 1: Sales Mix Donut Chart */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-900">
            Payment Mix (Cash / UPI / Udhaar)
          </h3>
          <span className="text-[11px] font-semibold text-slate-400">
            Tap slice
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="relative w-36 h-36 shrink-0">
            <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
              <circle
                cx="70"
                cy="70"
                r={R}
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="18"
              />
              {salesMix.total > 0 &&
                segments.map((seg) => (
                  <circle
                    key={seg.label}
                    cx="70"
                    cy="70"
                    r={R}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={activeSlice === seg.label ? 22 : 18}
                    strokeDasharray={`${seg.dash} ${C}`}
                    strokeDashoffset={seg.offset}
                    className="cursor-pointer transition-all duration-200"
                    onClick={() =>
                      setActiveSlice(activeSlice === seg.label ? null : seg.label)
                    }
                  />
                ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-[10px] font-bold uppercase text-slate-400">
                {activeSlice || "Total"}
              </span>
              <span className="text-base font-extrabold text-slate-900">
                ₹
                {activeSlice
                  ? segments.find((s) => s.label === activeSlice)?.value ?? 0
                  : salesMix.total}
              </span>
            </div>
          </div>

          <div className="flex-1 space-y-2.5">
            {segments.map((seg) => (
              <button
                key={seg.label}
                type="button"
                onClick={() =>
                  setActiveSlice(activeSlice === seg.label ? null : seg.label)
                }
                className={`w-full text-left p-2 rounded-xl border transition flex items-center justify-between ${
                  activeSlice === seg.label
                    ? "border-slate-900 bg-slate-50"
                    : "border-slate-100 hover:bg-slate-50"
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <span className={`w-2.5 h-2.5 rounded-full ${seg.bg}`} />
                  {seg.label}
                </span>
                <span className="text-xs font-extrabold text-slate-900">
                  ₹{seg.value}{" "}
                  <span className="text-slate-400 font-semibold">({seg.pct}%)</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart 2: Top Selling Items Horizontal Bar Chart */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-slate-900">
          Top Revenue Items (Counter Sales)
        </h3>
        {topItems.length === 0 ? (
          <p className="text-xs text-slate-500">No sales recorded yet.</p>
        ) : (
          <div className="space-y-2.5">
            {topItems.map((item) => {
              const widthPct = Math.max(8, Math.round((item.total / maxItemRev) * 100));
              return (
                <div key={item.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-800 truncate pr-2">
                      {item.name} ({item.qty} {item.unit})
                    </span>
                    <span className="font-extrabold text-slate-900 shrink-0">
                      ₹{item.total}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      </div>

      {/* Chart 3: Profit Margin % by SKU + Stock Health Stacked Bar */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Shelf Stock Health
            </h3>
            <span className="text-[11px] font-semibold text-slate-500">
              {inventory.length} SKUs
            </span>
          </div>
          <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
            <div
              className="bg-emerald-500 h-full"
              style={{ width: `${(healthyCount / totalSkus) * 100}%` }}
              title={`Healthy: ${healthyCount}`}
            />
            <div
              className="bg-amber-400 h-full"
              style={{ width: `${(lowStockCount / totalSkus) * 100}%` }}
              title={`Low Stock: ${lowStockCount}`}
            />
            <div
              className="bg-rose-500 h-full"
              style={{ width: `${(expiringSoonCount / totalSkus) * 100}%` }}
              title={`Expiring Soon: ${expiringSoonCount}`}
            />
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-slate-600">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Healthy ({healthyCount})
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              Low Stock ({lowStockCount})
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              Expiring ≤10d ({expiringSoonCount})
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-2">
          <h3 className="text-sm font-bold text-slate-900">
            Highest Margin SKUs (Cost vs. Selling)
          </h3>
          <div className="space-y-2">
            {topMarginSkus.map((sku) => (
              <div key={sku.name} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700 truncate pr-2">
                    {sku.name}
                  </span>
                  <span className="font-bold text-sky-700 shrink-0">
                    {sku.marginPct}% (+₹{sku.marginRs})
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-500"
                    style={{ width: `${Math.min(100, Math.max(8, sku.marginPct * 3))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
