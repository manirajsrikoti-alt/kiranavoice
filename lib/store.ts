import { create } from "zustand";
import { persist } from "zustand/middleware";
import Fuse from "fuse.js";
import {
  Customer,
  InventoryItem,
  Supplier,
  Transaction,
  TransactionItem,
  VoiceCommandPayload,
} from "./types";
import { VoiceProfile } from "./voiceprint";
import { computeStockPrediction } from "./analytics";
import {
  SEED_CUSTOMERS,
  SEED_INVENTORY,
  SEED_SUPPLIERS,
  SEED_TRANSACTIONS,
} from "@/data/seed";

export interface StoreSnapshot {
  customers: Customer[];
  inventory: InventoryItem[];
  suppliers: Supplier[];
  transactions: Transaction[];
}

export interface ConfirmationToast {
  id: string;
  title: string;
  subtitle: string;
  spokenReply: string;
  canUndo: boolean;
  uncertainNote?: string;
  qrPayload?: ActiveQrModal;
  invoiceTxn?: Transaction;
}

export interface PendingDisambiguation {
  payload: VoiceCommandPayload;
  spokenQuery: string;
  candidates: Customer[];
}

export interface PendingNewItem {
  payload: VoiceCommandPayload;
  itemName: string;
  qty: number;
  unit: string;
}

export interface PendingNewCustomer {
  payload: VoiceCommandPayload;
  customerName: string;
}

export interface ActiveQrModal {
  title: string;
  amount: number;
  customerId?: string;
  customerName?: string;
  note?: string;
}

export type AppTab = "counter" | "pos" | "inventory" | "suppliers" | "reports";
export type UiVoiceAction = "bill_scan" | "wispr_batch" | "voice_guard" | "export_csv" | null;

export type IndianLanguage =
  | "hi-IN"
  | "te-IN"
  | "ta-IN"
  | "kn-IN"
  | "ml-IN"
  | "mr-IN"
  | "bn-IN"
  | "gu-IN"
  | "pa-IN"
  | "or-IN"
  | "en-IN";

export interface ConversationTurn {
  role: "user" | "assistant";
  content: string;
}

interface KiranaState {
  storeName: string;
  upiId: string;
  language: IndianLanguage;
  conversationHistory: ConversationTurn[];
  addConversationTurn: (turn: ConversationTurn) => void;
  clearConversationHistory: () => void;
  theme: "light" | "dark";
  activeTab: AppTab;
  pendingUiAction: UiVoiceAction;
  cloudStatus: "local" | "syncing" | "synced";
  customers: Customer[];
  inventory: InventoryItem[];
  suppliers: Supplier[];
  transactions: Transaction[];
  lastSnapshot: StoreSnapshot | null;
  toast: ConfirmationToast | null;
  pendingDisambiguation: PendingDisambiguation | null;
  pendingNewItem: PendingNewItem | null;
  pendingNewCustomer: PendingNewCustomer | null;
  activeQr: ActiveQrModal | null;
  activeInvoiceTxn: Transaction | null;
  voiceProfiles: VoiceProfile[];
  voiceGuardEnabled: boolean;
  wakeWordEnabled: boolean;

  setLanguage: (lang: IndianLanguage) => void;
  toggleTheme: () => void;
  setActiveTab: (tab: AppTab) => void;
  clearPendingUiAction: () => void;
  setUpiId: (upiId: string) => void;
  openQrModal: (qr: ActiveQrModal) => void;
  closeQrModal: () => void;
  openInvoiceModal: (txn: Transaction) => void;
  closeInvoiceModal: () => void;
  markQrPaid: () => string;
  getShopBriefing: () => string;
  applyClearanceDiscount: (skuId: string, discountPct: number) => string;
  addCartTransaction: (
    cartItems: Array<{ skuId: string; qty: number }>,
    mode: "SALE_CASH" | "SALE_UPI" | "SALE_UDHAAR",
    customerId?: string
  ) => string;
  addVoiceProfile: (profile: VoiceProfile) => void;
  removeVoiceProfile: (id: string) => void;
  setVoiceGuardEnabled: (enabled: boolean) => void;
  setWakeWordEnabled: (enabled: boolean) => void;
  applyVoiceCommand: (
    payload: VoiceCommandPayload,
    resolvedCustomerId?: string
  ) => { spokenReply: string; needsInput?: boolean };
  resolveAmbiguousCustomer: (customerId: string) => string;
  dismissDisambiguation: () => void;
  submitNewItemPrice: (sellingPrice: number, costPrice?: number) => string;
  dismissNewItem: () => void;
  submitNewCustomerPhone: (phone: string) => string;
  dismissNewCustomer: () => void;
  updateCustomerPhone: (customerId: string, phone: string) => void;
  undoLastTransaction: () => void;
  dismissToast: () => void;
  teachAlias: (skuId: string, newAlias: string) => void;
  addSupplier: (name: string, phone: string) => string;
  importInventoryItems: (items: InventoryItem[]) => number;
  hydrateFromCloud: () => Promise<void>;
  resetDemoData: () => void;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

function findCustomerMatches(customers: Customer[], query: string): Customer[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const exactPrefix = customers.filter((c) =>
    c.name.toLowerCase().split(/\s+/).some((part) => part.startsWith(q)) ||
    c.name.toLowerCase().includes(q)
  );
  if (exactPrefix.length > 0) return exactPrefix;

  const fuse = new Fuse(customers, { keys: ["name"], threshold: 0.4 });
  return fuse.search(query).map((r) => r.item);
}

function findInventoryMatch(
  inventory: InventoryItem[],
  query: string
): InventoryItem | undefined {
  const q = query.trim().toLowerCase();
  const direct = inventory.find(
    (item) =>
      item.canonicalName.toLowerCase() === q ||
      item.aliases.some((a) => a.toLowerCase() === q)
  );
  if (direct) return direct;

  const fuse = new Fuse(inventory, {
    keys: ["canonicalName", "aliases"],
    threshold: 0.42,
  });
  return fuse.search(query)[0]?.item;
}

function findSupplierMatch(
  suppliers: Supplier[],
  query: string
): Supplier | undefined {
  const fuse = new Fuse(suppliers, { keys: ["name"], threshold: 0.4 });
  return fuse.search(query)[0]?.item;
}

export const useKiranaStore = create<KiranaState>()(
  persist(
    (set, get) => ({
      storeName: "Sri Lakshmi Kirana & General Store",
      upiId: "srilakshmikiranam@upi",
      language: "hi-IN" as IndianLanguage,
      conversationHistory: [] as ConversationTurn[],
      theme: "light",
      activeTab: "counter",
      pendingUiAction: null,
      cloudStatus: "local",
      customers: SEED_CUSTOMERS,
      inventory: SEED_INVENTORY,
      suppliers: SEED_SUPPLIERS,
      transactions: SEED_TRANSACTIONS,
      lastSnapshot: null,
      toast: null,
      pendingDisambiguation: null,
      pendingNewItem: null,
      pendingNewCustomer: null,
      activeQr: null,
      activeInvoiceTxn: null,
      voiceProfiles: [],
      voiceGuardEnabled: false,
      wakeWordEnabled: false,

      setLanguage: (language) => set({ language, conversationHistory: [] }),
      addConversationTurn: (turn) =>
        set((s) => ({
          conversationHistory: [...s.conversationHistory.slice(-8), turn],
        })),
      clearConversationHistory: () => set({ conversationHistory: [] }),
      toggleTheme: () =>
        set((s) => ({ theme: s.theme === "light" ? "dark" : "light" })),
      setActiveTab: (activeTab) => set({ activeTab }),
      clearPendingUiAction: () => set({ pendingUiAction: null }),
      setUpiId: (upiId) => set({ upiId }),
      openQrModal: (activeQr) => set({ activeQr }),
      closeQrModal: () => set({ activeQr: null }),
      openInvoiceModal: (activeInvoiceTxn) => set({ activeInvoiceTxn }),
      closeInvoiceModal: () => set({ activeInvoiceTxn: null }),

      markQrPaid: () => {
        const state = get();
        const qr = state.activeQr;
        if (!qr) return "";
        const isTe = state.language === "te-IN";

        if (qr.customerId) {
          const reply = state.applyVoiceCommand(
            {
              intent: "PAYMENT_RECEIVED",
              confidence: 1,
              needsClarification: false,
              customerName: qr.customerName,
              items: [],
              amount: qr.amount,
              paymentMode: "UPI",
              spokenReply: "",
            },
            qr.customerId
          ).spokenReply;
          set({ activeQr: null });
          return reply;
        }

        const snapshot: StoreSnapshot = {
          customers: structuredClone(state.customers),
          inventory: structuredClone(state.inventory),
          suppliers: structuredClone(state.suppliers),
          transactions: structuredClone(state.transactions),
        };
        const txn: Transaction = {
          id: `txn-${crypto.randomUUID().slice(0, 8)}`,
          type: "SALE_UPI",
          items: [],
          totalAmount: qr.amount,
          netProfit: Math.round(qr.amount * 0.14),
          note: qr.note || qr.title,
          timestamp: new Date().toISOString(),
        };
        const reply = isTe
          ? `₹${qr.amount} UPI payment vachindi.`
          : `₹${qr.amount} UPI payment mil gaya hai.`;
        set({
          activeQr: null,
          transactions: [txn, ...state.transactions],
          lastSnapshot: snapshot,
          toast: {
            id: crypto.randomUUID(),
            title: `UPI Paid · ₹${qr.amount}`,
            subtitle: qr.title,
            spokenReply: reply,
            canUndo: true,
          },
        });
        return reply;
      },

      getShopBriefing: () => {
        const state = get();
        const isTe = state.language === "te-IN";
        const today = todayIso();
        const expiring = state.inventory.filter((i) => {
          if (!i.expiryDate) return false;
          const diff =
            (new Date(i.expiryDate).getTime() - new Date(today).getTime()) /
            (1000 * 60 * 60 * 24);
          return diff <= 5;
        });
        const low = state.inventory.filter(
          (i) => i.stockQty <= i.lowStockThreshold
        );
        const predictedSoon = state.inventory
          .map((item) => ({
            item,
            pred: computeStockPrediction(item, state.transactions, today),
          }))
          .filter(
            (x) =>
              x.pred.daysLeft !== null &&
              x.pred.daysLeft <= 7 &&
              x.item.stockQty > 0
          )
          .sort((a, b) => (a.pred.daysLeft ?? 99) - (b.pred.daysLeft ?? 99));

        const totalUdhaar = state.customers.reduce(
          (s, c) => s + c.totalUdhaar,
          0
        );

        const expNames = expiring
          .slice(0, 2)
          .map((i) => i.canonicalName)
          .join(", ");
        const lowNames = low
          .slice(0, 2)
          .map((i) => i.canonicalName)
          .join(", ");
        const predSnippet =
          predictedSoon.length > 0
            ? predictedSoon
                .slice(0, 2)
                .map((x) =>
                  isTe
                    ? `${x.item.canonicalName} ${x.pred.daysLeft} days lo ayipothundi (${x.item.stockQty} ${x.item.unitType} undi)`
                    : `${x.item.canonicalName} ${x.pred.daysLeft} din mein khatam hogi (${x.item.stockQty} ${x.item.unitType} bachi hai)`
                )
                .join(". ") + ". "
            : "";

        const reply = isTe
          ? `Namaskaram! ${
              expiring.length > 0
                ? `${expiring.length} items (${expNames}) tvaralo expire avtunnayi, mundu shelf lo pettandi. `
                : ""
            }${predSnippet}${
              low.length > 0 && predictedSoon.length === 0
                ? `${low.length} items (${lowNames}) stock takkuva undi. `
                : ""
            }Motham customer baaki ₹${totalUdhaar} undi.`
          : `Namaste! ${
              expiring.length > 0
                ? `${expiring.length} items (${expNames}) jaldi expire hone wale hain, inhe aage rakhein. `
                : ""
            }${predSnippet}${
              low.length > 0 && predictedSoon.length === 0
                ? `${low.length} items (${lowNames}) low stock hain. `
                : ""
            }Total customer udhaar ₹${totalUdhaar} baaki hai.`;

        set({
          toast: {
            id: crypto.randomUUID(),
            title: isTe ? "Shop Briefing (TS)" : "Shop Briefing",
            subtitle: reply,
            spokenReply: reply,
            canUndo: false,
          },
        });
        return reply;
      },

      applyClearanceDiscount: (skuId, discountPct) => {
        const state = get();
        const isTe = state.language === "te-IN";
        const target = state.inventory.find((i) => i.skuId === skuId);
        if (!target) return "";
        const snapshot: StoreSnapshot = {
          customers: structuredClone(state.customers),
          inventory: structuredClone(state.inventory),
          suppliers: structuredClone(state.suppliers),
          transactions: structuredClone(state.transactions),
        };
        const newSell = Math.max(
          1,
          Math.round(target.sellingPrice * (1 - discountPct / 100))
        );
        const updatedInv = state.inventory.map((i) =>
          i.skuId === skuId ? { ...i, sellingPrice: newSell } : i
        );
        const reply = isTe
          ? `${target.canonicalName} meeda ${discountPct}% discount pettamu, kotha rate ₹${newSell}.`
          : `${target.canonicalName} par ${discountPct}% discount laga diya, naya rate ₹${newSell}.`;
        set({
          inventory: updatedInv,
          lastSnapshot: snapshot,
          toast: {
            id: crypto.randomUUID(),
            title: `${discountPct}% Off · ${target.canonicalName}`,
            subtitle: `New price ₹${newSell} (was ₹${target.sellingPrice})`,
            spokenReply: reply,
            canUndo: true,
          },
        });
        return reply;
      },

      addCartTransaction: (cartItems, mode, customerId) => {
        const state = get();
        if (cartItems.length === 0) return "";
        const isTe = state.language === "te-IN";
        const snapshot: StoreSnapshot = {
          customers: structuredClone(state.customers),
          inventory: structuredClone(state.inventory),
          suppliers: structuredClone(state.suppliers),
          transactions: structuredClone(state.transactions),
        };

        let updatedInv = [...state.inventory];
        const txnItems: TransactionItem[] = [];
        let totalAmount = 0;
        let totalProfit = 0;

        for (const ci of cartItems) {
          const sku = updatedInv.find((i) => i.skuId === ci.skuId);
          if (!sku) continue;
          const lineTotal = Number((sku.sellingPrice * ci.qty).toFixed(2));
          const lineProfit = Number(
            ((sku.sellingPrice - sku.costPrice) * ci.qty).toFixed(2)
          );
          totalAmount += lineTotal;
          totalProfit += lineProfit;
          updatedInv = updatedInv.map((inv) =>
            inv.skuId === sku.skuId
              ? {
                  ...inv,
                  stockQty: Math.max(0, Number((inv.stockQty - ci.qty).toFixed(2))),
                  lastSoldDate: todayIso(),
                }
              : inv
          );
          txnItems.push({
            skuId: sku.skuId,
            name: sku.canonicalName,
            qty: ci.qty,
            unit: sku.unitType,
            unitPrice: sku.sellingPrice,
            total: lineTotal,
          });
        }

        const cust = customerId
          ? state.customers.find((c) => c.id === customerId)
          : undefined;
        let updatedCustomers = state.customers;
        if (mode === "SALE_UDHAAR" && cust) {
          updatedCustomers = state.customers.map((c) =>
            c.id === cust.id
              ? { ...c, totalUdhaar: c.totalUdhaar + totalAmount, lastTxnDate: todayIso() }
              : c
          );
        }

        const txn: Transaction = {
          id: `txn-${crypto.randomUUID().slice(0, 8)}`,
          type: mode,
          customerId: cust?.id,
          customerName: cust?.name,
          items: txnItems,
          totalAmount,
          netProfit: totalProfit,
          timestamp: new Date().toISOString(),
        };

        const reply =
          mode === "SALE_UDHAAR" && cust
            ? isTe
              ? `${cust.name} khata lo ₹${totalAmount} raasamu.`
              : `${cust.name} ke khate mein ₹${totalAmount} likh diye.`
            : isTe
              ? `₹${totalAmount} bill complete ayindi.`
              : `₹${totalAmount} ka bill ban gaya.`;

        set({
          customers: updatedCustomers,
          inventory: updatedInv,
          transactions: [txn, ...state.transactions],
          lastSnapshot: snapshot,
          activeInvoiceTxn: txn,
          toast: {
            id: crypto.randomUUID(),
            title: `Bill Saved · ₹${totalAmount}`,
            subtitle: txnItems.map((i) => `${i.qty} ${i.name}`).join(", "),
            spokenReply: reply,
            canUndo: true,
            invoiceTxn: txn,
          },
        });
        return reply;
      },
      addVoiceProfile: (profile) =>
        set((s) => ({ voiceProfiles: [...s.voiceProfiles, profile] })),
      removeVoiceProfile: (id) =>
        set((s) => ({
          voiceProfiles: s.voiceProfiles.filter((p) => p.id !== id),
        })),
      setVoiceGuardEnabled: (voiceGuardEnabled) => set({ voiceGuardEnabled }),
      setWakeWordEnabled: (wakeWordEnabled) => set({ wakeWordEnabled }),

      applyVoiceCommand: (payload, resolvedCustomerId) => {
        const state = get();
        const isTe = state.language === "te-IN";
        const snapshot: StoreSnapshot = {
          customers: structuredClone(state.customers),
          inventory: structuredClone(state.inventory),
          suppliers: structuredClone(state.suppliers),
          transactions: structuredClone(state.transactions),
        };

        // Handle low-confidence / clarification
        if (payload.needsClarification && payload.clarificationQuestion) {
          set({
            toast: {
              id: crypto.randomUUID(),
              title: "Confirm Karo",
              subtitle: payload.clarificationQuestion,
              spokenReply: payload.clarificationQuestion,
              canUndo: false,
              uncertainNote: payload.clarificationQuestion,
            },
          });
          return { spokenReply: payload.clarificationQuestion, needsInput: true };
        }

        // 1. Queries (no state mutation)
        if (payload.intent === "QUERY_SUPPLIER") {
          const itemQuery = payload.items[0]?.name || payload.note || "";
          const sku = itemQuery ? findInventoryMatch(state.inventory, itemQuery) : undefined;
          const sup = sku
            ? state.suppliers.find((s) => s.id === sku.supplierId)
            : state.suppliers[0];
          const reply = sku && sup
            ? isTe
              ? `${sku.canonicalName} last supplier ${sup.name}, cost ₹${sku.costPrice}/${sku.unitType} undi.`
              : `${sku.canonicalName} ka last supplier ${sup.name} hai, cost ₹${sku.costPrice}/${sku.unitType}.`
            : payload.spokenReply;
          set({
            toast: {
              id: crypto.randomUUID(),
              title: "Supplier Recall",
              subtitle: reply,
              spokenReply: reply,
              canUndo: false,
            },
          });
          return { spokenReply: reply };
        }

        if (payload.intent === "QUERY_CUSTOMER_UDHAAR") {
          const matches = payload.customerName
            ? findCustomerMatches(state.customers, payload.customerName)
            : [];
          if (!resolvedCustomerId && matches.length > 1) {
            set({
              pendingDisambiguation: {
                payload,
                spokenQuery: payload.customerName || "",
                candidates: matches.slice(0, 3),
              },
            });
            const q = `${matches[0].name} ya ${matches[1].name}?`;
            return { spokenReply: q, needsInput: true };
          }
          const cust = resolvedCustomerId
            ? state.customers.find((c) => c.id === resolvedCustomerId)
            : matches[0];
          const reply = cust
            ? isTe
              ? `${cust.name} motham baaki ₹${cust.totalUdhaar} undi.`
              : `${cust.name} ka total udhaar ₹${cust.totalUdhaar} hai.`
            : isTe
              ? "Customer khata lo dorakaledu."
              : "Customer khata mein nahi mila.";
          set({
            toast: {
              id: crypto.randomUUID(),
              title: "Khata Balance",
              subtitle: reply,
              spokenReply: reply,
              canUndo: false,
            },
          });
          return { spokenReply: reply };
        }

        if (payload.intent === "QUERY_ANALYTICS") {
          const today = todayIso();
          const todayTxns = state.transactions.filter((t) =>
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
          const profit = todayTxns.reduce((s, t) => s + t.netProfit, 0);
          const reply = isTe
            ? `Ivala sale: Cash ₹${cash}, UPI ₹${upi}, Baaki ₹${udhaar}. Net profit ₹${profit}.`
            : `Aaj ki sale: Cash ₹${cash}, UPI ₹${upi}, Udhaar ₹${udhaar}. Net profit ₹${profit}.`;
          set({
            toast: {
              id: crypto.randomUUID(),
              title: "Aaj Ka Hisab",
              subtitle: reply,
              spokenReply: reply,
              canUndo: false,
            },
          });
          return { spokenReply: reply };
        }

        if (payload.intent === "QUERY_BRIEFING") {
          const reply = get().getShopBriefing();
          return { spokenReply: reply };
        }

        if (payload.intent === "SHOW_QR") {
          const matches = payload.customerName
            ? findCustomerMatches(state.customers, payload.customerName)
            : [];
          if (!resolvedCustomerId && matches.length > 1) {
            set({
              pendingDisambiguation: {
                payload,
                spokenQuery: payload.customerName || "",
                candidates: matches.slice(0, 3),
              },
            });
            return {
              spokenReply: `${matches[0].name} ya ${matches[1].name}?`,
              needsInput: true,
            };
          }
          const cust = resolvedCustomerId
            ? state.customers.find((c) => c.id === resolvedCustomerId)
            : matches[0];
          const amt = payload.amount || cust?.totalUdhaar || 100;
          const title = cust
            ? `${cust.name} · Udhaar Payment`
            : "Counter UPI Payment";
          const reply = isTe
            ? `₹${amt} UPI QR code screen meeda undi.`
            : `₹${amt} ka UPI QR code screen par dikhaya gaya hai.`;
          set({
            activeQr: {
              title,
              amount: amt,
              customerId: cust?.id,
              customerName: cust?.name,
              note: title,
            },
          });
          return { spokenReply: reply };
        }

        if (payload.intent === "APPLY_DISCOUNT") {
          const itemQuery = payload.items[0]?.name || payload.note || "";
          const sku = itemQuery
            ? findInventoryMatch(state.inventory, itemQuery)
            : undefined;
          if (!sku) {
            const reply = isTe
              ? "Item inventory lo dorakaledu."
              : "Item inventory mein nahi mila.";
            return { spokenReply: reply };
          }
          const pct = payload.discountPercent || 20;
          const reply = get().applyClearanceDiscount(sku.skuId, pct);
          return { spokenReply: reply };
        }

        if (payload.intent === "NAVIGATE_ACTION") {
          const act = payload.navigationAction;
          let reply = payload.spokenReply || "Done.";
          if (act === "counter" || act === "pos" || act === "inventory" || act === "suppliers" || act === "reports") {
            set({ activeTab: act });
            const label = act === "pos" ? "Quick POS Billing" : act;
            reply = payload.spokenReply || (isTe ? `${label} open chesamu.` : `${label} khol diya hai.`);
          } else if (act === "night_mode") {
            set({ theme: "dark" });
            reply = payload.spokenReply || "Night mode on ho gaya.";
          } else if (act === "morning_mode") {
            set({ theme: "light" });
            reply = payload.spokenReply || "Morning mode on ho gaya.";
          } else if (act === "lang_te") {
            set({ language: "te-IN" });
            reply = "Telangana Telugu mode on chesamu.";
          } else if (act === "lang_hi") {
            set({ language: "hi-IN" });
            reply = "Hinglish mode on ho gaya.";
          } else if (act === "bill_scan" || act === "wispr_batch" || act === "voice_guard" || act === "export_csv") {
            set({ pendingUiAction: act });
            reply = payload.spokenReply || `${act.replace("_", " ")} khol diya hai.`;
          }
          set({
            toast: {
              id: crypto.randomUUID(),
              title: "Voice Action",
              subtitle: reply,
              spokenReply: reply,
              canUndo: false,
            },
          });
          return { spokenReply: reply };
        }

        if (payload.intent === "ADD_SUPPLIER") {
          if (!payload.supplierName?.trim()) {
            const q = isTe
              ? "Supplier peru cheppandi."
              : "Supplier ka naam bolein.";
            return { spokenReply: q, needsInput: true };
          }
          const reply = get().addSupplier(
            payload.supplierName,
            payload.supplierPhone || "919800000000"
          );
          return { spokenReply: reply };
        }

        // 2. Customer resolution for UDHAAR / PAYMENT_RECEIVED
        let targetCustomer: Customer | undefined;
        if (
          payload.intent === "SALE_UDHAAR" ||
          payload.intent === "PAYMENT_RECEIVED"
        ) {
          if (resolvedCustomerId) {
            targetCustomer = state.customers.find((c) => c.id === resolvedCustomerId);
          } else if (payload.customerName) {
            const matches = findCustomerMatches(state.customers, payload.customerName);
            if (matches.length > 1) {
              set({
                pendingDisambiguation: {
                  payload,
                  spokenQuery: payload.customerName,
                  candidates: matches.slice(0, 3),
                },
              });
              const q = `${matches[0].name} ya ${matches[1].name}?`;
              return { spokenReply: q, needsInput: true };
            }
            targetCustomer = matches[0];
            if (!targetCustomer) {
              if (payload.intent === "SALE_UDHAAR") {
                set({
                  pendingNewCustomer: {
                    payload,
                    customerName: payload.customerName,
                  },
                });
                const q = isTe
                  ? `${payload.customerName} kotha customer — mobile number cheppandi.`
                  : `${payload.customerName} naya customer hai — mobile number daalein.`;
                return { spokenReply: q, needsInput: true };
              }
              return {
                spokenReply: isTe
                  ? `${payload.customerName} khata lo dorakaledu.`
                  : `${payload.customerName} khata mein nahi mila.`,
              };
            }
          } else if (payload.intent === "SALE_UDHAAR") {
            const q = isTe
              ? "Yevariki khata lo rayali? Customer peru cheppandi."
              : "Kis customer ke khate mein likhna hai? Naam bolein.";
            set({
              toast: {
                id: crypto.randomUUID(),
                title: "Customer Name Needed",
                subtitle: q,
                spokenReply: q,
                canUndo: false,
                uncertainNote: q,
              },
            });
            return { spokenReply: q, needsInput: true };
          }
        }

        // 3. Payment Received
        if (payload.intent === "PAYMENT_RECEIVED") {
          const amt = payload.amount || 0;
          if (!targetCustomer || amt <= 0) {
            return { spokenReply: "Customer aur amount clear nahi hua." };
          }
          const updatedCustomers = state.customers.map((c) =>
            c.id === targetCustomer!.id
              ? {
                  ...c,
                  totalUdhaar: Math.max(0, c.totalUdhaar - amt),
                  lastTxnDate: todayIso(),
                }
              : c
          );
          const newBalance = Math.max(0, targetCustomer.totalUdhaar - amt);
          const txn: Transaction = {
            id: `txn-${crypto.randomUUID().slice(0, 8)}`,
            type: "PAYMENT_RECEIVED",
            customerId: targetCustomer.id,
            customerName: targetCustomer.name,
            items: [],
            totalAmount: amt,
            netProfit: 0,
            note: payload.paymentMode || "UPI",
            timestamp: new Date().toISOString(),
          };
          const reply = isTe
            ? `${targetCustomer.name} ₹${amt} kattaru, baki ₹${newBalance} undi.`
            : `${targetCustomer.name} ke ₹${amt} jama ho gaye, ab baki udhaar ₹${newBalance} hai.`;
          set({
            customers: updatedCustomers,
            transactions: [txn, ...state.transactions],
            lastSnapshot: snapshot,
            toast: {
              id: crypto.randomUUID(),
              title: `Payment Jama · ₹${amt}`,
              subtitle: `${targetCustomer.name} · Remaining Udhaar ₹${newBalance}`,
              spokenReply: reply,
              canUndo: true,
            },
          });
          return { spokenReply: reply };
        }

        // 4. Expense
        if (payload.intent === "EXPENSE") {
          const amt = payload.amount || 0;
          const txn: Transaction = {
            id: `txn-${crypto.randomUUID().slice(0, 8)}`,
            type: "EXPENSE",
            items: [],
            totalAmount: amt,
            netProfit: -amt,
            note: payload.note || "Shop expense",
            timestamp: new Date().toISOString(),
          };
          const reply = isTe
            ? `Galla nundi ₹${amt} kharchu (${txn.note}) raasamu.`
            : `Galla se ₹${amt} kharch (${txn.note}) likh liya hai.`;
          set({
            transactions: [txn, ...state.transactions],
            lastSnapshot: snapshot,
            toast: {
              id: crypto.randomUUID(),
              title: `Galla Expense · ₹${amt}`,
              subtitle: txn.note || "Expense logged",
              spokenReply: reply,
              canUndo: true,
            },
          });
          return { spokenReply: reply };
        }

        // 5. Wholesale Purchase Stock
        if (payload.intent === "PURCHASE_STOCK") {
          const sup = payload.supplierName
            ? findSupplierMatch(state.suppliers, payload.supplierName) || {
                id: `sup-${crypto.randomUUID().slice(0, 6)}`,
                name: payload.supplierName,
                phone: "919800000000",
                payableDue: 0,
              }
            : state.suppliers[0];

          let updatedInv = [...state.inventory];
          let totalPurchase = 0;
          const txnItems: TransactionItem[] = [];

          for (const item of payload.items) {
            const existing = findInventoryMatch(updatedInv, item.name);
            const unitCost =
              item.bulkPackSizeKg && item.costPrice
                ? Number((item.costPrice / item.bulkPackSizeKg).toFixed(2))
                : item.costPrice ?? existing?.costPrice ?? 0;
            const addedQty = item.bulkPackSizeKg
              ? item.qty * item.bulkPackSizeKg
              : item.qty;
            const lineTotal = unitCost * addedQty;
            totalPurchase += lineTotal;

            if (existing) {
              updatedInv = updatedInv.map((inv) =>
                inv.skuId === existing.skuId
                  ? {
                      ...inv,
                      stockQty: inv.stockQty + addedQty,
                      costPrice: unitCost || inv.costPrice,
                      mrp: item.mrp || inv.mrp,
                      sellingPrice: item.sellingPrice || item.mrp || inv.sellingPrice,
                      expiryDate: item.expiryDate || inv.expiryDate,
                      supplierId: sup.id,
                    }
                  : inv
              );
              txnItems.push({
                skuId: existing.skuId,
                name: existing.canonicalName,
                qty: addedQty,
                unit: existing.unitType,
                unitPrice: unitCost,
                total: lineTotal,
              });
            } else {
              const newSku: InventoryItem = {
                skuId: `sku-${crypto.randomUUID().slice(0, 6)}`,
                canonicalName: item.name,
                aliases: [item.name.toLowerCase()],
                unitType: (item.unit as InventoryItem["unitType"]) || "pcs",
                costPrice: unitCost,
                mrp: item.mrp || unitCost * 1.15,
                sellingPrice: item.sellingPrice || item.mrp || unitCost * 1.12,
                stockQty: addedQty,
                lowStockThreshold: 5,
                expiryDate: item.expiryDate,
                supplierId: sup.id,
                lastSoldDate: todayIso(),
              };
              updatedInv.push(newSku);
              txnItems.push({
                skuId: newSku.skuId,
                name: newSku.canonicalName,
                qty: addedQty,
                unit: newSku.unitType,
                unitPrice: unitCost,
                total: lineTotal,
              });
            }
          }

          const supExists = state.suppliers.some((s) => s.id === sup.id);
          const updatedSuppliers = supExists
            ? state.suppliers.map((s) =>
                s.id === sup.id
                  ? { ...s, payableDue: s.payableDue + totalPurchase }
                  : s
              )
            : [...state.suppliers, { ...sup, payableDue: totalPurchase }];

          const txn: Transaction = {
            id: `txn-${crypto.randomUUID().slice(0, 8)}`,
            type: "PURCHASE",
            supplierId: sup.id,
            supplierName: sup.name,
            items: txnItems,
            totalAmount: totalPurchase,
            netProfit: 0,
            timestamp: new Date().toISOString(),
          };

          const reply =
            payload.spokenReply ||
            `${sup.name} se ${txnItems.map((i) => `${i.qty} ${i.name}`).join(", ")} stock mein add ho gaya.`;

          set({
            inventory: updatedInv,
            suppliers: updatedSuppliers,
            transactions: [txn, ...state.transactions],
            lastSnapshot: snapshot,
            toast: {
              id: crypto.randomUUID(),
              title: `Stock Added · ${sup.name}`,
              subtitle: txnItems
                .map((i) => `${i.qty} ${i.unit} ${i.name} (Cost ₹${i.unitPrice})`)
                .join(" · "),
              spokenReply: reply,
              canUndo: true,
            },
          });
          return { spokenReply: reply };
        }

        // 6. Sales (UDHAAR / CASH / UPI)
        if (
          payload.intent === "SALE_UDHAAR" ||
          payload.intent === "SALE_CASH" ||
          payload.intent === "SALE_UPI"
        ) {
          let updatedInv = [...state.inventory];
          const txnItems: TransactionItem[] = [];
          let totalAmount = 0;
          let totalProfit = 0;

          for (const item of payload.items) {
            const sku = findInventoryMatch(updatedInv, item.name);
            if (!sku) {
              set({
                pendingNewItem: {
                  payload,
                  itemName: item.name,
                  qty: item.qty,
                  unit: item.unit,
                },
              });
              const q = `${item.name} naya item hai—selling rate kya rakhna hai?`;
              return { spokenReply: q, needsInput: true };
            }

            const lineTotal = Number((sku.sellingPrice * item.qty).toFixed(2));
            const lineProfit = Number(
              ((sku.sellingPrice - sku.costPrice) * item.qty).toFixed(2)
            );
            totalAmount += lineTotal;
            totalProfit += lineProfit;

            updatedInv = updatedInv.map((inv) =>
              inv.skuId === sku.skuId
                ? {
                    ...inv,
                    stockQty: Math.max(0, Number((inv.stockQty - item.qty).toFixed(2))),
                    lastSoldDate: todayIso(),
                  }
                : inv
            );

            txnItems.push({
              skuId: sku.skuId,
              name: sku.canonicalName,
              qty: item.qty,
              unit: sku.unitType,
              unitPrice: sku.sellingPrice,
              total: lineTotal,
            });
          }

          if (txnItems.length === 0 && payload.amount && payload.amount > 0) {
            totalAmount = payload.amount;
            totalProfit = Math.round(payload.amount * 0.14);
          }

          if (totalAmount <= 0) {
            const q = isTe
              ? "Amount leda items clear ga cheppandi."
              : "Amount ya items clear nahi hue, phir se bolein.";
            set({
              toast: {
                id: crypto.randomUUID(),
                title: "Amount Needed",
                subtitle: q,
                spokenReply: q,
                canUndo: false,
                uncertainNote: q,
              },
            });
            return { spokenReply: q, needsInput: true };
          }

          let updatedCustomers = state.customers;
          let newUdhaar = 0;
          if (payload.intent === "SALE_UDHAAR" && targetCustomer) {
            updatedCustomers = state.customers.map((c) => {
              if (c.id !== targetCustomer!.id) return c;
              newUdhaar = c.totalUdhaar + totalAmount;
              return { ...c, totalUdhaar: newUdhaar, lastTxnDate: todayIso() };
            });
          }

          const txn: Transaction = {
            id: `txn-${crypto.randomUUID().slice(0, 8)}`,
            type: payload.intent,
            customerId: targetCustomer?.id,
            customerName: targetCustomer?.name,
            items: txnItems,
            totalAmount,
            netProfit: totalProfit,
            note:
              txnItems.length === 0
                ? payload.note || "Direct udhaar / counter amount"
                : payload.note,
            timestamp: new Date().toISOString(),
          };

          const reply =
            payload.intent === "SALE_UDHAAR" && targetCustomer
              ? isTe
                ? `${targetCustomer.name} khata lo ₹${totalAmount} raasamu, motham baaki ₹${newUdhaar} undi.`
                : `${targetCustomer.name} ke khate mein ₹${totalAmount} likh diye, ab total udhaar ₹${newUdhaar} hai.`
              : isTe
                ? `₹${totalAmount} ${payload.intent === "SALE_UPI" ? "UPI" : "Cash"} sale raasamu.`
                : `₹${totalAmount} ${payload.intent === "SALE_UPI" ? "UPI" : "Cash"} sale darj ho gayi.`;

          set({
            customers: updatedCustomers,
            inventory: updatedInv,
            transactions: [txn, ...state.transactions],
            lastSnapshot: snapshot,
            toast: {
              id: crypto.randomUUID(),
              title:
                payload.intent === "SALE_UDHAAR" && targetCustomer
                  ? `Udhaar · ${targetCustomer.name} (+₹${totalAmount})`
                  : `${payload.intent === "SALE_UPI" ? "UPI" : "Cash"} Sale · ₹${totalAmount}`,
              subtitle:
                txnItems.length > 0
                  ? txnItems
                      .map((i) => `${i.qty} ${i.unit} ${i.name} (₹${i.total})`)
                      .join(", ")
                  : targetCustomer
                    ? `Direct entry · Total Udhaar ₹${newUdhaar}`
                    : `Direct counter entry ₹${totalAmount}`,
              spokenReply: reply,
              canUndo: true,
              invoiceTxn: txn,
              qrPayload: {
                title: targetCustomer
                  ? `${targetCustomer.name} · Udhaar Pay`
                  : "Counter UPI Payment",
                amount:
                  payload.intent === "SALE_UDHAAR" && targetCustomer
                    ? newUdhaar
                    : totalAmount,
                customerId: targetCustomer?.id,
                customerName: targetCustomer?.name,
                note: targetCustomer
                  ? `Udhaar payment ${targetCustomer.name}`
                  : "Counter bill",
              },
            },
          });
          return { spokenReply: reply };
        }

        const fallback = payload.spokenReply || "Samajh nahi aaya, phir se bolein.";
        set({
          toast: {
            id: crypto.randomUUID(),
            title: "Samajh Nahi Aaya",
            subtitle: fallback,
            spokenReply: fallback,
            canUndo: false,
          },
        });
        return { spokenReply: fallback };
      },

      resolveAmbiguousCustomer: (customerId) => {
        const pending = get().pendingDisambiguation;
        if (!pending) return "";
        set({ pendingDisambiguation: null });
        const res = get().applyVoiceCommand(pending.payload, customerId);
        return res.spokenReply;
      },

      dismissDisambiguation: () => set({ pendingDisambiguation: null }),

      submitNewItemPrice: (sellingPrice, costPrice) => {
        const pending = get().pendingNewItem;
        if (!pending) return "";
        const newSku: InventoryItem = {
          skuId: `sku-${crypto.randomUUID().slice(0, 6)}`,
          canonicalName: pending.itemName,
          aliases: [pending.itemName.toLowerCase()],
          unitType: (pending.unit as InventoryItem["unitType"]) || "pcs",
          costPrice: costPrice ?? Number((sellingPrice * 0.85).toFixed(2)),
          mrp: sellingPrice,
          sellingPrice,
          stockQty: Math.max(10, pending.qty),
          lowStockThreshold: 5,
          supplierId: get().suppliers[0]?.id || "sup-gupta",
          lastSoldDate: todayIso(),
        };
        set((s) => ({
          inventory: [...s.inventory, newSku],
          pendingNewItem: null,
        }));
        const res = get().applyVoiceCommand(pending.payload);
        return res.spokenReply;
      },

      dismissNewItem: () => set({ pendingNewItem: null }),

      submitNewCustomerPhone: (phone) => {
        const pending = get().pendingNewCustomer;
        if (!pending) return "";
        const digits = phone.replace(/\D/g, "").slice(-10);
        const newCust: Customer = {
          id: `cust-${crypto.randomUUID().slice(0, 8)}`,
          name: pending.customerName,
          phone: digits.length >= 10 ? digits : "0000000000",
          totalUdhaar: 0,
          lastTxnDate: todayIso(),
        };
        set((s) => ({
          customers: [...s.customers, newCust],
          pendingNewCustomer: null,
        }));
        const res = get().applyVoiceCommand(pending.payload, newCust.id);
        return res.spokenReply;
      },

      dismissNewCustomer: () => set({ pendingNewCustomer: null }),

      updateCustomerPhone: (customerId, phone) => {
        const digits = phone.replace(/\D/g, "").slice(-10);
        if (digits.length < 10) return;
        set((s) => ({
          customers: s.customers.map((c) =>
            c.id === customerId ? { ...c, phone: digits } : c
          ),
        }));
      },

      undoLastTransaction: () => {
        const snap = get().lastSnapshot;
        if (!snap) return;
        set({
          customers: snap.customers,
          inventory: snap.inventory,
          suppliers: snap.suppliers,
          transactions: snap.transactions,
          lastSnapshot: null,
          toast: {
            id: crypto.randomUUID(),
            title: "Entry Undone",
            subtitle: "Pichli entry wapas hata di gayi hai.",
            spokenReply: "Pichli entry undo kar di gayi hai.",
            canUndo: false,
          },
        });
      },

      dismissToast: () => set({ toast: null }),

      teachAlias: (skuId, newAlias) => {
        const clean = newAlias.trim().toLowerCase();
        if (!clean) return;
        set((s) => ({
          inventory: s.inventory.map((inv) =>
            inv.skuId === skuId && !inv.aliases.includes(clean)
              ? { ...inv, aliases: [...inv.aliases, clean] }
              : inv
          ),
        }));
      },

      addSupplier: (name, phone) => {
        const cleanName = name.trim();
        if (!cleanName) return "";
        const digits = phone.replace(/\D/g, "");
        const formattedPhone =
          digits.length === 10 ? `91${digits}` : digits || "919800000000";
        const state = get();
        const isTe = state.language === "te-IN";
        const exists = state.suppliers.find(
          (s) => s.name.toLowerCase() === cleanName.toLowerCase()
        );
        if (exists) {
          const reply = isTe
            ? `${exists.name} supplier already list lo undi.`
            : `${exists.name} supplier list mein pehle se hai.`;
          set({
            toast: {
              id: crypto.randomUUID(),
              title: "Supplier Exists",
              subtitle: reply,
              spokenReply: reply,
              canUndo: false,
            },
          });
          return reply;
        }
        const newSup: Supplier = {
          id: `sup-${crypto.randomUUID().slice(0, 6)}`,
          name: cleanName,
          phone: formattedPhone,
          payableDue: 0,
        };
        const reply = isTe
          ? `${cleanName} supplier list lo add chesamu.`
          : `${cleanName} ko supplier list mein add kar diya hai.`;
        set({
          suppliers: [...state.suppliers, newSup],
          activeTab: "suppliers",
          toast: {
            id: crypto.randomUUID(),
            title: `Supplier Added · ${cleanName}`,
            subtitle: `+${formattedPhone}`,
            spokenReply: reply,
            canUndo: false,
          },
        });
        return reply;
      },

      importInventoryItems: (incoming) => {
        if (incoming.length === 0) return 0;
        const state = get();
        const byId = new Map(state.inventory.map((i) => [i.skuId, i]));
        for (const item of incoming) {
          byId.set(item.skuId, item);
        }
        set({
          inventory: Array.from(byId.values()),
          toast: {
            id: crypto.randomUUID(),
            title: `Imported ${incoming.length} Products`,
            subtitle: "Inventory updated from CSV.",
            spokenReply: `${incoming.length} items CSV se inventory mein add ho gaye.`,
            canUndo: false,
          },
        });
        return incoming.length;
      },

      hydrateFromCloud: async () => {
        if (typeof window === "undefined") return;
        try {
          set({ cloudStatus: "syncing" });
          const res = await fetch("/api/store");
          const data = (await res.json()) as {
            source?: string;
            customers?: Customer[];
            suppliers?: Supplier[];
            inventory?: InventoryItem[];
            transactions?: Transaction[];
          };
          if (
            data.source === "supabase" &&
            data.customers &&
            data.inventory &&
            data.suppliers &&
            data.transactions
          ) {
            skipNextCloudSync = true;
            set({
              customers: data.customers,
              suppliers: data.suppliers,
              inventory: data.inventory,
              transactions: data.transactions,
              cloudStatus: "synced",
            });
          } else {
            set({ cloudStatus: "local" });
          }
        } catch {
          set({ cloudStatus: "local" });
        }
      },

      resetDemoData: () => {
        skipNextCloudSync = true;
        set({
          customers: SEED_CUSTOMERS,
          inventory: SEED_INVENTORY,
          suppliers: SEED_SUPPLIERS,
          transactions: SEED_TRANSACTIONS,
          lastSnapshot: null,
          toast: null,
          pendingDisambiguation: null,
          pendingNewItem: null,
          pendingNewCustomer: null,
        });
        if (typeof window !== "undefined") {
          fetch("/api/store", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reset: true }),
          }).catch(() => {});
        }
      },
    }),
    {
      name: "kiranavoice-store-v1",
      partialize: (state) => ({
        language: state.language,
        theme: state.theme,
        customers: state.customers,
        inventory: state.inventory,
        suppliers: state.suppliers,
        transactions: state.transactions,
        voiceProfiles: state.voiceProfiles,
        voiceGuardEnabled: state.voiceGuardEnabled,
        wakeWordEnabled: state.wakeWordEnabled,
      }),
    }
  )
);

let skipNextCloudSync = false;
let cloudSyncTimer: ReturnType<typeof setTimeout> | null = null;

if (typeof window !== "undefined") {
  useKiranaStore.subscribe((state, prevState) => {
    const dataChanged =
      state.customers !== prevState.customers ||
      state.inventory !== prevState.inventory ||
      state.suppliers !== prevState.suppliers ||
      state.transactions !== prevState.transactions;
    if (!dataChanged) return;
    if (skipNextCloudSync) {
      skipNextCloudSync = false;
      return;
    }
    if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(async () => {
      try {
        useKiranaStore.setState({ cloudStatus: "syncing" });
        const res = await fetch("/api/store", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customers: state.customers,
            suppliers: state.suppliers,
            inventory: state.inventory,
            transactions: state.transactions,
          }),
        });
        const data = (await res.json()) as { ok?: boolean };
        useKiranaStore.setState({
          cloudStatus: data.ok ? "synced" : "local",
        });
      } catch {
        useKiranaStore.setState({ cloudStatus: "local" });
      }
    }, 500);
  });
}
