"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  BarChart3,
  Camera,
  Download,
  ExternalLink,
  FileText,
  Globe,
  IndianRupee,
  MessageCircle,
  Minus,
  Moon,
  Package,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShoppingCart,
  Store,
  Sun,
  Tag,
  TrendingUp,
  Truck,
  Upload,
  Users,
  Volume2,
  WifiOff,
} from "lucide-react";
import { useKiranaStore } from "@/lib/store";
import { computeCustomerRisk, computeStockPrediction } from "@/lib/analytics";
import { getLangMeta } from "@/lib/i18n";
import { inventoryToCsv, parseInventoryCsv } from "@/lib/csv";
import { VoiceBar, speakIndianReply } from "@/components/VoiceBar";
import { Modals } from "@/components/Modals";
import { ReportsCharts } from "@/components/ReportsCharts";
import { CameraCapture } from "@/components/CameraCapture";
import { VoiceItemSchema } from "@/lib/types";
import { z } from "zod";

function daysBetween(dateA: string, dateB: string) {
  const ms = new Date(dateB).getTime() - new Date(dateA).getTime();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

export default function HomePage() {
  const tab = useKiranaStore((s) => s.activeTab);
  const setTab = useKiranaStore((s) => s.setActiveTab);
  const pendingUiAction = useKiranaStore((s) => s.pendingUiAction);
  const clearPendingUiAction = useKiranaStore((s) => s.clearPendingUiAction);
  const [invSearch, setInvSearch] = useState("");
  const [aliasTarget, setAliasTarget] = useState<string | null>(null);
  const [aliasText, setAliasText] = useState("");

  // Quick Desktop POS Cart state
  const [posSearch, setPosSearch] = useState("");
  const [cart, setCart] = useState<Array<{ skuId: string; qty: number }>>([]);
  const [posCustomerId, setPosCustomerId] = useState<string>("");

  // Inline Bill Scan state on Suppliers tab
  const [billFile, setBillFile] = useState<File | null>(null);
  const [billNote, setBillNote] = useState("");
  const [scanningBill, setScanningBill] = useState(false);
  const [billError, setBillError] = useState("");

  // Inline customer phone editor
  const [phoneEditId, setPhoneEditId] = useState<string | null>(null);
  const [phoneEditVal, setPhoneEditVal] = useState("");

  // Supplier Finder & Add Supplier state
  const [finderCity, setFinderCity] = useState("Hyderabad");
  const [finderItem, setFinderItem] = useState("Kirana Wholesale");
  const [finderResults, setFinderResults] = useState<
    Array<{ id: string; name: string; category: string; phone: string; area: string }>
  >([]);
  const [findingSuppliers, setFindingSuppliers] = useState(false);
  const [finderError, setFinderError] = useState("");
  const [newSupName, setNewSupName] = useState("");
  const [newSupPhone, setNewSupPhone] = useState("");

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
  const addSupplier = useKiranaStore((s) => s.addSupplier);
  const updateCustomerPhone = useKiranaStore((s) => s.updateCustomerPhone);
  const importInventoryItems = useKiranaStore((s) => s.importInventoryItems);
  const openQrModal = useKiranaStore((s) => s.openQrModal);
  const openInvoiceModal = useKiranaStore((s) => s.openInvoiceModal);
  const isOffline = useSyncExternalStore(
    (cb) => {
      window.addEventListener("online", cb);
      window.addEventListener("offline", cb);
      return () => {
        window.removeEventListener("online", cb);
        window.removeEventListener("offline", cb);
      };
    },
    () => !navigator.onLine,
    () => false
  );
  const getShopBriefing = useKiranaStore((s) => s.getShopBriefing);
  const applyClearanceDiscount = useKiranaStore((s) => s.applyClearanceDiscount);
  const addCartTransaction = useKiranaStore((s) => s.addCartTransaction);
  const applyVoiceCommand = useKiranaStore((s) => s.applyVoiceCommand);
  const hydrateFromCloud = useKiranaStore((s) => s.hydrateFromCloud);
  const cloudStatus = useKiranaStore((s) => s.cloudStatus);
  const resetDemoData = useKiranaStore((s) => s.resetDemoData);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    hydrateFromCloud();
  }, [hydrateFromCloud]);

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const today = useSyncExternalStore(
    () => () => {},
    () => new Date().toISOString().slice(0, 10),
    () => "2026-11-26"
  );

  const stats = useMemo(() => {
    const todayTxns = transactions.filter((t) => t.timestamp.startsWith(today));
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
    const lowStock = inventory.filter((i) => i.stockQty <= i.lowStockThreshold);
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

  const cartDetails = useMemo(() => {
    const map = new Map(inventory.map((i) => [i.skuId, i]));
    const lines = cart
      .map((c) => {
        const sku = map.get(c.skuId);
        if (!sku) return null;
        return {
          ...c,
          name: sku.canonicalName,
          unit: sku.unitType,
          price: sku.sellingPrice,
          total: Number((sku.sellingPrice * c.qty).toFixed(2)),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    const grandTotal = lines.reduce((s, l) => s + l.total, 0);
    return { lines, grandTotal };
  }, [cart, inventory]);

  const dailySoldItems = useMemo(() => {
    const map = new Map<
      string,
      { name: string; qty: number; unit: string; total: number }
    >();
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

  function addToCart(skuId: string) {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.skuId === skuId);
      if (idx === -1) return [...prev, { skuId, qty: 1 }];
      return prev.map((item, i) =>
        i === idx ? { ...item, qty: item.qty + 1 } : item
      );
    });
  }

  function updateCartQty(skuId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => (i.skuId === skuId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }

  async function checkoutCart(mode: "SALE_CASH" | "SALE_UPI" | "SALE_UDHAAR") {
    if (cart.length === 0) return;
    if (mode === "SALE_UDHAAR" && !posCustomerId) return;
    const reply = addCartTransaction(cart, mode, posCustomerId || undefined);
    setCart([]);
    setPosCustomerId("");
    if (reply) await speakIndianReply(reply, false, language);
  }

  async function handleBriefing() {
    const reply = getShopBriefing();
    await speakIndianReply(reply, false, language);
  }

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

  useEffect(() => {
    if (pendingUiAction === "export_csv") {
      const csv = inventoryToCsv(inventory);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kiranavoice-inventory-${today}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      clearPendingUiAction();
    }
  }, [pendingUiAction, inventory, today, clearPendingUiAction]);

  async function handleImportCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseInventoryCsv(text);
    importInventoryItems(parsed);
    e.target.value = "";
  }

  async function handleFindSuppliers(e: React.FormEvent) {
    e.preventDefault();
    if (!finderCity.trim() || findingSuppliers) return;
    setFindingSuppliers(true);
    setFinderError("");
    try {
      const res = await fetch(
        `/api/supplier-finder?city=${encodeURIComponent(finderCity.trim())}&q=${encodeURIComponent(finderItem.trim())}`
      );
      const data = (await res.json()) as {
        results?: Array<{ id: string; name: string; category: string; phone: string; area: string }>;
        error?: string;
      };
      setFinderResults(data.results || []);
      if (data.error) setFinderError(data.error);
      else if (!data.results?.length) setFinderError("No matching shops found in OSM; use IndiaMART / TradeIndia links.");
    } catch {
      setFinderError("Directory unavailable right now. Use IndiaMART / TradeIndia links.");
    } finally {
      setFindingSuppliers(false);
    }
  }

  async function handleInlineBillScan(e: React.FormEvent) {
    e.preventDefault();
    if (!billFile || scanningBill) return;
    setScanningBill(true);
    setBillError("");
    try {
      const form = new FormData();
      form.append("image", billFile);
      form.append("note", billNote);
      form.append("language", language);
      const res = await fetch("/api/bill-scan", { method: "POST", body: form });
      const data = (await res.json()) as {
        bill?: {
          supplierName?: string;
          items?: Array<z.infer<typeof VoiceItemSchema>>;
          spokenReply?: string;
        };
        error?: string;
      };
      if (data.error) {
        setBillError(data.error);
        return;
      }
      if (data.bill?.items?.length) {
        const result = applyVoiceCommand({
          intent: "PURCHASE_STOCK",
          confidence: 0.95,
          needsClarification: false,
          supplierName: data.bill.supplierName,
          items: data.bill.items,
          spokenReply:
            data.bill.spokenReply ||
            `${data.bill.items.length} items bill se stock mein add ho gaye.`,
        });
        setBillFile(null);
        setBillNote("");
        await speakIndianReply(result.spokenReply, false, language);
      } else {
        setBillError("Could not read items from bill photo.");
      }
    } catch {
      setBillError("Bill scan unavailable right now.");
    } finally {
      setScanningBill(false);
    }
  }

  const navItems = [
    { id: "counter", label: "Counter & Khata", short: "Counter", icon: IndianRupee },
    { id: "pos", label: "Quick POS Billing", short: "POS Bill", icon: ShoppingCart },
    { id: "inventory", label: "Inventory & CSV", short: "Inventory", icon: Package },
    { id: "suppliers", label: "Suppliers & Bills", short: "Suppliers", icon: Truck },
    { id: "reports", label: "Power BI Reports", short: "Reports", icon: BarChart3 },
  ] as const;

  const totalPendingUdhaar = customers.reduce((s, c) => s + c.totalUdhaar, 0);

  return (
    <div
      className={
        theme === "dark"
          ? "dark min-h-screen bg-slate-950 text-slate-100 pb-36 transition-colors"
          : "min-h-screen bg-[#f4f6f9] text-slate-900 pb-36 transition-colors"
      }
    >
      <Modals />

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-slate-950 text-white border-r border-white/10 z-30 p-4 justify-between">
        <div className="space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <Store className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold leading-tight truncate">{storeName}</h1>
              <p className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1.5">
                <span>Desktop POS</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-slate-300">
                  {cloudStatus === "synced"
                    ? "Supabase Live"
                    : cloudStatus === "syncing"
                      ? "Syncing..."
                      : "Local"}
                </span>
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500/20 to-slate-900 p-3.5 border border-emerald-500/30">
            <p className="text-[10px] uppercase tracking-wider text-emerald-300/80 font-bold">
              Live Galla (Cash Box)
            </p>
            <p className="text-2xl font-extrabold text-emerald-400 mt-0.5 tabular-nums">
              ₹{stats.gallaCash}
            </p>
          </div>

          <nav className="space-y-1">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center gap-2.5 transition cursor-pointer ${
                  tab === id
                    ? "bg-emerald-500 text-slate-950 shadow-sm"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleBriefing}
            className="w-full py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-bold text-white flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-emerald-400" />
            Hear Shop Briefing
          </button>
        </div>

        <div className="space-y-2.5 pt-4 border-t border-white/10">
          {/* Language Selection */}
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1 flex items-center gap-1.5">
            🌐 Language
          </div>
          <div className="grid grid-cols-2 gap-1">
            {([
              { code: "hi-IN", label: "हिंदी", sub: "Hinglish" },
              { code: "te-IN", label: "తెలుగు", sub: "Telugu" },
              { code: "ta-IN", label: "தமிழ்", sub: "Tamil" },
              { code: "kn-IN", label: "ಕನ್ನಡ", sub: "Kannada" },
              { code: "ml-IN", label: "മലയാളം", sub: "Malayalam" },
              { code: "mr-IN", label: "मराठी", sub: "Marathi" },
              { code: "bn-IN", label: "বাংলা", sub: "Bengali" },
              { code: "gu-IN", label: "ગુજરાતી", sub: "Gujarati" },
              { code: "pa-IN", label: "ਪੰਜਾਬੀ", sub: "Punjabi" },
              { code: "or-IN", label: "ଓଡ଼ିଆ", sub: "Odia" },
              { code: "en-IN", label: "English", sub: "Indian Eng" },
            ] as const).map(({ code, label, sub }) => (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition cursor-pointer flex flex-col items-center leading-tight ${
                  language === code
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white border border-white/10"
                }`}
              >
                <span className="text-sm">{label}</span>
                <span className="text-[9px] opacity-75">{sub}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex-1 py-1.5 px-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  Morning
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  Night
                </>
              )}
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="py-1.5 px-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              title="Reset demo data"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-slate-950/95 backdrop-blur-md text-white border-b border-white/10 shadow-sm">
        <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
                <Store className="w-4 h-4 text-emerald-400" />
              </div>
              <h1 className="text-base font-bold tracking-tight truncate">{storeName}</h1>
            </div>
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              <div className="inline-flex rounded-full bg-slate-900 p-0.5 border border-white/10">
                <button
                  type="button"
                  onClick={() => setLanguage("hi-IN")}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    language === "hi-IN"
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Hinglish
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("te-IN")}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    language === "te-IN"
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  తెలుగు (TS)
                </button>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 px-2 py-0.5 rounded-full bg-white/5 cursor-pointer"
                aria-label={theme === "dark" ? "Switch to Morning mode" : "Switch to Night mode"}
              >
                {theme === "dark" ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white px-2 py-0.5 rounded-full hover:bg-white/5 cursor-pointer"
                title="Reset demo data"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="text-right shrink-0 bg-gradient-to-br from-emerald-500/20 to-slate-900 px-3 py-1.5 rounded-2xl border border-emerald-500/30">
            <p className="text-[10px] uppercase tracking-wider text-emerald-300/80 font-bold">
              Live Galla
            </p>
            <p className="text-lg font-extrabold text-emerald-400 leading-tight tabular-nums">
              ₹{stats.gallaCash}
            </p>
          </div>
        </div>

        <nav className="max-w-xl mx-auto px-3 pb-2.5 grid grid-cols-5 gap-1">
          {navItems.map(({ id, short, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[40px] py-2 px-1 rounded-xl text-[11px] font-bold flex flex-col sm:flex-row items-center justify-center gap-1 transition cursor-pointer ${
                tab === id
                  ? "bg-emerald-500 text-slate-950 shadow-sm"
                  : "bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{short}</span>
            </button>
          ))}
        </nav>
      </header>

      <div className="lg:pl-64">
        <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 lg:py-6 space-y-4">
          {isOffline && (
            <div className="rounded-xl bg-amber-100 border border-amber-300 text-amber-950 px-3.5 py-2 text-xs font-semibold flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
              Offline PWA Mode active — Khata &amp; POS bills are saved locally and will sync when internet returns.
            </div>
          )}
          {tab === "counter" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Column: Overview, KPIs, Urgent Alerts & Log */}
              <div className="lg:col-span-7 space-y-4">
                {/* Voice Prompt Hint + Briefing */}
                <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950 text-white px-4 py-3 shadow-sm border border-slate-800 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      Say in {getLangMeta(language).name}
                    </p>
                    <p className="text-xs text-slate-200 truncate mt-0.5">
                      {getLangMeta(language).samplePrompt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleBriefing}
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 shrink-0 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Briefing
                  </button>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-2 gap-3">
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
                          ₹{totalPendingUdhaar}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Urgent Alerts + Expiry Bachao Discount */}
                {(urgentAlerts.expiringSoon.length > 0 ||
                  urgentAlerts.lowStock.length > 0) && (
                  <section className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 space-y-2.5">
                    <h2 className="text-sm font-bold text-amber-950 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      Urgent Alerts ({urgentAlerts.expiringSoon.length} Expiry ·{" "}
                      {urgentAlerts.lowStock.length} Low Stock)
                    </h2>
                    <div className="space-y-1.5">
                      {urgentAlerts.expiringSoon.map((item) => {
                        const days = daysBetween(today, item.expiryDate!);
                        const offerMsg = encodeURIComponent(
                          `Fresh Offer at ${storeName}: ${item.canonicalName} now at ₹${Math.round(item.sellingPrice * 0.8)} (20% Off today)!`
                        );
                        return (
                          <div
                            key={`exp-${item.skuId}`}
                            className="flex items-center justify-between gap-2 text-xs px-2.5 py-2 rounded-xl bg-rose-100/80 text-rose-950 border border-rose-200"
                          >
                            <span className="font-semibold">
                              {item.canonicalName}:{" "}
                              {days <= 0 ? "Expired!" : `Exp in ${days}d`} (₹{item.sellingPrice})
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={async () => {
                                  const r = applyClearanceDiscount(item.skuId, 20);
                                  if (r) await speakIndianReply(r, false, language);
                                }}
                                className="px-2 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Tag className="w-3 h-3" />
                                20% Off
                              </button>
                              <a
                                href={`https://wa.me/?text=${offerMsg}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                              >
                                Offer
                              </a>
                            </div>
                          </div>
                        );
                      })}
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {urgentAlerts.lowStock.map((item) => {
                          const pred = computeStockPrediction(item, transactions, today);
                          return (
                            <span
                              key={`low-${item.skuId}`}
                              className="text-xs px-2.5 py-1 rounded-lg bg-amber-100 text-amber-950 font-semibold border border-amber-300"
                            >
                              {item.canonicalName}: Only {item.stockQty} {item.unitType}
                              {pred.daysLeft !== null ? ` (~${pred.daysLeft}d left)` : ""}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </section>
                )}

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
                        <div className="flex items-center gap-2 shrink-0">
                          {(t.type === "SALE_CASH" ||
                            t.type === "SALE_UPI" ||
                            t.type === "SALE_UDHAAR") && (
                            <button
                              type="button"
                              onClick={() => openInvoiceModal(t)}
                              className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              title="Open GST Invoice & WhatsApp"
                            >
                              <FileText className="w-3 h-3" />
                              Bill
                            </button>
                          )}
                          <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                            ₹{t.totalAmount}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Right Column: Customer Khata */}
              <div className="lg:col-span-5">
                <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3 lg:sticky lg:top-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-emerald-600" />
                      Customer Khata (Udhaar)
                    </h2>
                    <span className="text-xs font-semibold text-slate-500">
                      QR &amp; WhatsApp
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
                      const risk = computeCustomerRisk(c, transactions, today);
                      const riskBadgeClass =
                        risk.level === "HIGH"
                          ? "bg-rose-100 text-rose-800 border-rose-200"
                          : risk.level === "MEDIUM"
                            ? "bg-amber-100 text-amber-800 border-amber-200"
                            : "bg-emerald-100 text-emerald-800 border-emerald-200";
                      const waText = encodeURIComponent(
                        `Namaste ${c.name} ji, ${storeName} par aapka total udhaar ₹${c.totalUdhaar} baaki hai. Kripya UPI ya cash se jama kar dein.`
                      );
                      return (
                        <div key={c.id} className="py-2.5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-700 shrink-0">
                                {initials}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <p className="text-sm font-bold text-slate-900 truncate">
                                    {c.name}
                                  </p>
                                  {c.totalUdhaar > 0 && (
                                    <span
                                      className={`px-1.5 py-0.5 rounded-md border text-[9px] font-extrabold uppercase tracking-wider ${riskBadgeClass}`}
                                      title={risk.reason}
                                    >
                                      {risk.level} RISK
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-500">
                                  {c.phone === "0000000000" ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPhoneEditId(
                                          phoneEditId === c.id ? null : c.id
                                        );
                                        setPhoneEditVal("");
                                      }}
                                      className="text-amber-600 font-semibold hover:underline cursor-pointer"
                                    >
                                      + Add mobile number
                                    </button>
                                  ) : (
                                    `••••${c.phone.slice(-4)}`
                                  )}{" "}
                                  · {c.lastTxnDate}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`text-sm font-extrabold tabular-nums mr-1 ${
                                  c.totalUdhaar > 0
                                    ? "text-rose-600"
                                    : "text-emerald-600"
                                }`}
                              >
                                ₹{c.totalUdhaar}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  openQrModal({
                                    title: `${c.name} · Udhaar Pay`,
                                    amount: c.totalUdhaar || 100,
                                    customerId: c.id,
                                    customerName: c.name,
                                    note: `Udhaar payment ${c.name}`,
                                  })
                                }
                                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 flex items-center justify-center transition cursor-pointer"
                                aria-label={`Show UPI QR for ${c.name}`}
                                title="Show UPI QR"
                              >
                                <QrCode className="w-4 h-4" />
                              </button>
                              {c.totalUdhaar > 0 && c.phone !== "0000000000" && (
                                <a
                                  href={`https://wa.me/91${c.phone}?text=${waText}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 flex items-center justify-center transition"
                                  aria-label={`Send WhatsApp reminder to ${c.name}`}
                                  title="Send WhatsApp reminder"
                                >
                                  <MessageCircle className="w-4 h-4" />
                                </a>
                              )}
                            </div>
                          </div>
                          {phoneEditId === c.id && (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                updateCustomerPhone(c.id, phoneEditVal);
                                setPhoneEditId(null);
                                setPhoneEditVal("");
                              }}
                              className="flex gap-2 pl-12"
                            >
                              <input
                                type="tel"
                                maxLength={10}
                                value={phoneEditVal}
                                onChange={(e) =>
                                  setPhoneEditVal(e.target.value.replace(/\D/g, ""))
                                }
                                placeholder="10-digit mobile number"
                                className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-900"
                              />
                              <button
                                type="submit"
                                disabled={phoneEditVal.length < 10}
                                className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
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
              </div>
            </div>
          )}

          {tab === "pos" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: Product Catalog Picker */}
              <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                      <ShoppingCart className="w-4 h-4 text-emerald-600" />
                      Quick POS Billing Catalog
                    </h2>
                    <p className="text-xs text-slate-500">
                      Tap products to add to bill, or speak via Auto VAD anytime.
                    </p>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={posSearch}
                    onChange={(e) => setPosSearch(e.target.value)}
                    placeholder="Search SKU or Hinglish/Telugu alias (chini, tel, sakkara, doodh)..."
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {(posSearch.trim()
                    ? inventory.filter(
                        (i) =>
                          i.canonicalName
                            .toLowerCase()
                            .includes(posSearch.trim().toLowerCase()) ||
                          i.aliases.some((a) =>
                            a.toLowerCase().includes(posSearch.trim().toLowerCase())
                          )
                      )
                    : inventory
                  ).map((sku) => (
                    <button
                      key={sku.skuId}
                      type="button"
                      onClick={() => addToCart(sku.skuId)}
                      className="text-left p-3 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 transition cursor-pointer space-y-1"
                    >
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {sku.canonicalName}
                      </p>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-extrabold text-emerald-700 tabular-nums">
                          ₹{sku.sellingPrice}/{sku.unitType}
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          Stock: {sku.stockQty}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Right: Live Bill Cart & Payment */}
              <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm space-y-3 lg:sticky lg:top-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-slate-900">
                    Current Counter Bill
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      openQrModal({
                        title: "Counter UPI Payment",
                        amount: cartDetails.grandTotal || 100,
                        note: "Counter bill",
                      })
                    }
                    className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                    Pay QR
                  </button>
                </div>

                {cartDetails.lines.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                    No items in bill yet. Tap items on the left or speak into the mic.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {cartDetails.lines.map((line) => (
                        <div
                          key={line.skuId}
                          className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl"
                        >
                          <span className="font-semibold text-slate-800 truncate pr-2">
                            {line.name} (₹{line.price}/{line.unit})
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateCartQty(line.skuId, -1)}
                              className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-bold tabular-nums w-5 text-center">
                              {line.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(line.skuId, 1)}
                              className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            <span className="font-extrabold text-slate-900 tabular-nums w-14 text-right">
                              ₹{line.total}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <select
                        value={posCustomerId}
                        onChange={(e) => setPosCustomerId(e.target.value)}
                        className="text-xs rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-slate-800 flex-1 min-w-[160px]"
                      >
                        <option value="">Customer (for Udhaar)...</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} (₹{c.totalUdhaar})
                          </option>
                        ))}
                      </select>
                      <p className="text-base font-extrabold text-slate-900 tabular-nums">
                        Total: ₹{cartDetails.grandTotal}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => checkoutCart("SALE_CASH")}
                        className="py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                      >
                        Cash Bill
                      </button>
                      <button
                        type="button"
                        onClick={() => checkoutCart("SALE_UPI")}
                        className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        UPI Bill
                      </button>
                      <button
                        type="button"
                        disabled={!posCustomerId}
                        onClick={() => checkoutCart("SALE_UDHAAR")}
                        className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                      >
                        Add Udhaar
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {tab === "inventory" && (
            <section className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[220px]">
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
                  className="px-3.5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-slate-800 shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => csvInputRef.current?.click()}
                  className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-50 shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import CSV
                </button>
                <input
                  ref={csvInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleImportCsv}
                  className="hidden"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {filteredInventory.map((item) => {
                  const margin = item.sellingPrice - item.costPrice;
                  const expDays = item.expiryDate
                    ? daysBetween(today, item.expiryDate)
                    : null;
                  const stockPred = computeStockPrediction(item, transactions, today);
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
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums ${
                              item.stockQty <= item.lowStockThreshold
                                ? "bg-amber-100 text-amber-900"
                                : "bg-slate-100 text-slate-800"
                            }`}
                          >
                            {item.stockQty} {item.unitType}
                          </span>
                          {stockPred.daysLeft !== null && (
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                                stockPred.daysLeft <= 5
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              ~{stockPred.daysLeft}d left ({stockPred.dailyBurnRate}/{item.unitType === "kg" ? "kg" : "d"})
                            </span>
                          )}
                        </div>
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

                        <div className="flex items-center gap-1.5">
                          {expDays !== null && expDays <= 10 && (
                            <button
                              type="button"
                              onClick={async () => {
                                const r = applyClearanceDiscount(item.skuId, 20);
                                if (r) await speakIndianReply(r, false, language);
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold cursor-pointer"
                            >
                              20% Off ({expDays}d)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setAliasTarget(
                                aliasTarget === item.skuId ? null : item.skuId
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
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
                            className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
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
            <section className="space-y-4">
              {/* Find & Add Wholesalers (IndiaMART / TradeIndia / Local OSM + Manual) */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-emerald-600" />
                    Find &amp; Add Wholesalers (IndiaMART &amp; Local)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Search local distributors or browse wholesale rates on IndiaMART / TradeIndia, then save to Supabase.
                  </p>
                </div>

                <form
                  onSubmit={handleFindSuppliers}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2"
                >
                  <input
                    type="text"
                    value={finderItem}
                    onChange={(e) => setFinderItem(e.target.value)}
                    placeholder="Product (e.g. Sugar 50kg, Oil)"
                    className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                  <input
                    type="text"
                    value={finderCity}
                    onChange={(e) => setFinderCity(e.target.value)}
                    placeholder="City (e.g. Hyderabad, Warangal)"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={findingSuppliers}
                    className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    {findingSuppliers ? "Searching..." : "Find Local"}
                  </button>
                </form>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={`https://dir.indiamart.com/search.mp?ss=${encodeURIComponent(`${finderItem} ${finderCity}`.trim())}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    Search on IndiaMART
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={`https://www.tradeindia.com/search.html?keyword=${encodeURIComponent(`${finderItem} ${finderCity}`.trim())}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    Search on TradeIndia
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {finderError && (
                  <p className="text-xs text-amber-700">{finderError}</p>
                )}

                {finderResults.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {finderResults.map((r) => (
                      <div
                        key={r.id}
                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {r.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {r.category} · {r.area} {r.phone ? `· ${r.phone}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const reply = addSupplier(r.name, r.phone || "919800000000");
                            if (reply) await speakIndianReply(reply, false, language);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                        >
                          + Add
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newSupName.trim()) return;
                    const reply = addSupplier(newSupName, newSupPhone);
                    setNewSupName("");
                    setNewSupPhone("");
                    if (reply) await speakIndianReply(reply, false, language);
                  }}
                  className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2"
                >
                  <input
                    type="text"
                    required
                    value={newSupName}
                    onChange={(e) => setNewSupName(e.target.value)}
                    placeholder="Add supplier name (e.g. Balaji Agencies)"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                  <input
                    type="tel"
                    value={newSupPhone}
                    onChange={(e) => setNewSupPhone(e.target.value.replace(/\D/g, ""))}
                    placeholder="Phone (e.g. 9848011223)"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                  <button
                    type="submit"
                    className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Supplier
                  </button>
                </form>
              </div>

              {/* Wholesale Bill Photo + Voice Hybrid Card */}
              <form
                onSubmit={handleInlineBillScan}
                className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-emerald-600" />
                      Scan Wholesale Bill (Nova Vision)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Take a live camera photo or upload a supplier *parchi* to auto-update stock, cost &amp; MRP.
                    </p>
                  </div>
                </div>
                <CameraCapture onCapture={(file) => setBillFile(file)} />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => setBillFile(e.target.files?.[0] || null)}
                    className="text-xs text-slate-700 file:mr-2.5 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-slate-900 file:text-white file:font-semibold"
                  />
                  <input
                    type="text"
                    value={billNote}
                    onChange={(e) => setBillNote(e.target.value)}
                    placeholder='Optional note (e.g. "Gupta Traders bill")'
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={scanningBill || !billFile}
                    className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    {scanningBill ? "Scanning Bill..." : "Scan & Add to Stock"}
                  </button>
                </div>
                {billError && (
                  <p className="text-xs font-medium text-rose-600">{billError}</p>
                )}
              </form>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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
                        .map(
                          (i) =>
                            `- ${i.canonicalName} (Current stock: ${i.stockQty} ${i.unitType})`
                        )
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
                          <p className="text-sm font-extrabold text-amber-700 tabular-nums">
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
              </div>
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

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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
                          <span className="font-bold text-slate-900 tabular-nums">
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
                          <span className="text-xs font-bold text-rose-800 tabular-nums">
                            {item.stockQty} {item.unitType}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      <VoiceBar />
    </div>
  );
}
