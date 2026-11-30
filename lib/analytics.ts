import { Customer, InventoryItem, Transaction } from "./types";

export interface StockPrediction {
  skuId: string;
  dailyBurnRate: number;
  daysLeft: number | null;
  isUrgent: boolean;
}

export interface CustomerRisk {
  level: "LOW" | "MEDIUM" | "HIGH";
  score: number; // 0-100
  daysSinceLastTxn: number;
  reason: string;
}

export interface GstInvoiceLine {
  name: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  total: number;
}

export interface GstInvoiceData {
  invoiceNo: string;
  dateStr: string;
  storeName: string;
  gstin: string;
  upiId: string;
  customerName: string;
  customerPhone?: string;
  paymentMode: string;
  lines: GstInvoiceLine[];
  taxableSubtotal: number;
  totalCgst: number;
  totalSgst: number;
  grandTotal: number;
}

function diffDays(fromIso: string, toIso: string): number {
  const a = new Date(fromIso.slice(0, 10)).getTime();
  const b = new Date(toIso.slice(0, 10)).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.round((b - a) / (1000 * 60 * 60 * 24)));
}

/**
 * Computes daily sales burn rate and estimated days until stockout for an inventory item.
 */
export function computeStockPrediction(
  item: InventoryItem,
  transactions: Transaction[],
  todayIso: string
): StockPrediction {
  let totalSoldQty = 0;
  let earliestDate = todayIso;

  for (const txn of transactions) {
    if (
      txn.type !== "SALE_CASH" &&
      txn.type !== "SALE_UPI" &&
      txn.type !== "SALE_UDHAAR"
    ) {
      continue;
    }
    const txnDate = txn.timestamp.slice(0, 10);
    if (txnDate < earliestDate) earliestDate = txnDate;

    for (const line of txn.items) {
      const matchesSku = line.skuId && line.skuId === item.skuId;
      const matchesName =
        line.name.toLowerCase() === item.canonicalName.toLowerCase();
      if (matchesSku || matchesName) {
        totalSoldQty += line.qty;
      }
    }
  }

  // Use at least a 7-day baseline window so single-day spikes don't distort wildly
  const spanDays = Math.max(7, diffDays(earliestDate, todayIso) + 1);
  const dailyBurnRate = Number((totalSoldQty / spanDays).toFixed(2));

  if (dailyBurnRate <= 0) {
    return {
      skuId: item.skuId,
      dailyBurnRate: 0,
      daysLeft: null,
      isUrgent: item.stockQty <= item.lowStockThreshold,
    };
  }

  const daysLeft = Math.max(0, Math.ceil(item.stockQty / dailyBurnRate));
  return {
    skuId: item.skuId,
    dailyBurnRate,
    daysLeft,
    isUrgent: daysLeft <= 7 || item.stockQty <= item.lowStockThreshold,
  };
}

/**
 * Evaluates customer credit risk based on udhaar balance, overdue days, and repayment ratio.
 */
export function computeCustomerRisk(
  customer: Customer,
  transactions: Transaction[],
  todayIso: string
): CustomerRisk {
  if (customer.totalUdhaar <= 0) {
    return {
      level: "LOW",
      score: 5,
      daysSinceLastTxn: diffDays(customer.lastTxnDate, todayIso),
      reason: "Clear khata",
    };
  }

  const daysSince = diffDays(customer.lastTxnDate, todayIso);
  let udhaarSum = 0;
  let paidSum = 0;
  for (const t of transactions) {
    if (t.customerId !== customer.id) continue;
    if (t.type === "SALE_UDHAAR") udhaarSum += t.totalAmount;
    if (t.type === "PAYMENT_RECEIVED") paidSum += t.totalAmount;
  }

  let score = 0;
  // Balance weight (max 45)
  if (customer.totalUdhaar >= 3000) score += 45;
  else if (customer.totalUdhaar >= 1500) score += 30;
  else if (customer.totalUdhaar >= 500) score += 15;
  else score += 5;

  // Age weight (max 35)
  if (daysSince >= 30) score += 35;
  else if (daysSince >= 14) score += 22;
  else if (daysSince >= 7) score += 10;

  // Repayment ratio weight (max 20)
  const repaymentRatio = udhaarSum > 0 ? paidSum / udhaarSum : 1;
  if (repaymentRatio < 0.25 && udhaarSum > 500) score += 20;
  else if (repaymentRatio < 0.5 && udhaarSum > 500) score += 10;

  const clamped = Math.min(100, score);
  if (clamped >= 60) {
    return {
      level: "HIGH",
      score: clamped,
      daysSinceLastTxn: daysSince,
      reason: `${daysSince}d pending · ₹${customer.totalUdhaar}`,
    };
  }
  if (clamped >= 30) {
    return {
      level: "MEDIUM",
      score: clamped,
      daysSinceLastTxn: daysSince,
      reason: `${daysSince}d · ₹${customer.totalUdhaar} due`,
    };
  }
  return {
    level: "LOW",
    score: clamped,
    daysSinceLastTxn: daysSince,
    reason: "Regular payer",
  };
}

/**
 * Generates an Indian GST-compliant tax invoice breakdown (inclusive 5% GST split into 2.5% CGST + 2.5% SGST).
 */
export function buildGstInvoiceData(
  txn: Transaction,
  storeName: string,
  upiId: string,
  customer?: Customer
): GstInvoiceData {
  const lines: GstInvoiceLine[] =
    txn.items.length > 0
      ? txn.items.map((item) => {
          const taxable = Number((item.total / 1.05).toFixed(2));
          const gst = Number((item.total - taxable).toFixed(2));
          const cgst = Number((gst / 2).toFixed(2));
          const sgst = Number((gst - cgst).toFixed(2));
          return {
            name: item.name,
            hsn: "2106",
            qty: item.qty,
            unit: item.unit,
            rate: item.unitPrice,
            taxableValue: taxable,
            cgst,
            sgst,
            total: item.total,
          };
        })
      : [
          (() => {
            const taxable = Number((txn.totalAmount / 1.05).toFixed(2));
            const gst = Number((txn.totalAmount - taxable).toFixed(2));
            const cgst = Number((gst / 2).toFixed(2));
            const sgst = Number((gst - cgst).toFixed(2));
            return {
              name: txn.note || "Kirana Bill Amount",
              hsn: "2106",
              qty: 1,
              unit: "bill",
              rate: txn.totalAmount,
              taxableValue: taxable,
              cgst,
              sgst,
              total: txn.totalAmount,
            };
          })(),
        ];

  const taxableSubtotal = Number(
    lines.reduce((s, l) => s + l.taxableValue, 0).toFixed(2)
  );
  const totalCgst = Number(lines.reduce((s, l) => s + l.cgst, 0).toFixed(2));
  const totalSgst = Number(lines.reduce((s, l) => s + l.sgst, 0).toFixed(2));
  const grandTotal = Number(
    lines.reduce((s, l) => s + l.total, 0).toFixed(2)
  );

  const modeLabel =
    txn.type === "SALE_UDHAAR"
      ? "UDHAAR (CREDIT)"
      : txn.type === "SALE_UPI"
        ? "UPI PAID"
        : "CASH PAID";

  return {
    invoiceNo: `INV-${txn.id.replace("txn-", "").toUpperCase()}`,
    dateStr: new Date(txn.timestamp).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
    storeName,
    gstin: "36AABCK1234M1Z5",
    upiId,
    customerName: customer?.name || txn.customerName || "Walk-in Customer",
    customerPhone: customer?.phone !== "0000000000" ? customer?.phone : undefined,
    paymentMode: modeLabel,
    lines,
    taxableSubtotal,
    totalCgst,
    totalSgst,
    grandTotal,
  };
}

/**
 * Builds a pre-filled WhatsApp invoice link for the customer.
 */
export function buildWhatsAppBillUrl(invoice: GstInvoiceData): string {
  const itemLines = invoice.lines
    .map((l) => `• ${l.name} (${l.qty} ${l.unit}) = ₹${l.total}`)
    .join("\n");

  const upiLink = `upi://pay?pa=${encodeURIComponent(invoice.upiId)}&pn=${encodeURIComponent(invoice.storeName)}&am=${invoice.grandTotal}&cu=INR`;

  const msg = [
    `*${invoice.storeName}*`,
    `🧾 Tax Invoice: ${invoice.invoiceNo}`,
    `📅 ${invoice.dateStr}`,
    `👤 Customer: ${invoice.customerName}`,
    `-------------------------`,
    itemLines,
    `-------------------------`,
    `Taxable: ₹${invoice.taxableSubtotal} | CGST+SGST (5%): ₹${(invoice.totalCgst + invoice.totalSgst).toFixed(2)}`,
    `*Grand Total: ₹${invoice.grandTotal}* (${invoice.paymentMode})`,
    invoice.paymentMode.includes("UDHAAR")
      ? `\nPay via UPI: ${upiLink}`
      : `\nThank you for shopping with us! 🙏`,
  ].join("\n");

  const cleanPhone = invoice.customerPhone?.replace(/\D/g, "") || "";
  const phonePrefix =
    cleanPhone.length === 10
      ? `91${cleanPhone}`
      : cleanPhone.length > 10
        ? cleanPhone
        : "";

  return `https://wa.me/${phonePrefix}?text=${encodeURIComponent(msg)}`;
}
