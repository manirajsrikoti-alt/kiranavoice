import { z } from "zod";

export type TransactionType =
  | "SALE_CASH"
  | "SALE_UPI"
  | "SALE_UDHAAR"
  | "PURCHASE"
  | "EXPENSE"
  | "PAYMENT_RECEIVED";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  totalUdhaar: number;
  lastTxnDate: string;
}

export interface InventoryItem {
  skuId: string;
  canonicalName: string;
  aliases: string[];
  unitType: "kg" | "L" | "pcs" | "pkt" | "peti";
  looseConversionRatio?: number; // e.g., 50 kg per peti/sack
  costPrice: number;
  mrp: number;
  sellingPrice: number;
  stockQty: number;
  lowStockThreshold: number;
  expiryDate?: string; // YYYY-MM-DD
  supplierId: string;
  lastSoldDate: string; // YYYY-MM-DD
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  payableDue: number;
}

export interface TransactionItem {
  skuId?: string;
  name: string;
  qty: number;
  unit: string;
  unitPrice: number;
  total: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  customerId?: string;
  customerName?: string;
  supplierId?: string;
  supplierName?: string;
  items: TransactionItem[];
  totalAmount: number;
  netProfit: number;
  note?: string;
  timestamp: string;
}

export const VoiceIntentSchema = z.enum([
  "SALE_UDHAAR",
  "SALE_CASH",
  "SALE_UPI",
  "PAYMENT_RECEIVED",
  "PURCHASE_STOCK",
  "EXPENSE",
  "QUERY_SUPPLIER",
  "QUERY_CUSTOMER_UDHAAR",
  "QUERY_ANALYTICS",
  "QUERY_BRIEFING",
  "SHOW_QR",
  "APPLY_DISCOUNT",
  "NAVIGATE_ACTION",
  "ADD_SUPPLIER",
  "ADD_INVENTORY_ITEM",
  "UNKNOWN",
]);

export const VoiceItemSchema = z.object({
  name: z.string().describe("Spoken or canonical item name, e.g. Sugar, Cooking Oil, Amul Butter"),
  qty: z.number().positive().default(1).describe("Numeric quantity (convert paav=0.25, aadha=0.5, sawa=1.25, dedh=1.5, dhai=2.5; default 1 if unspecified)"),
  unit: z.string().default("pcs").describe("Unit: kg, L, pcs, pkt, peti"),
  costPrice: z.number().nonnegative().optional().describe("Wholesale cost per unit if mentioned"),
  mrp: z.number().nonnegative().optional().describe("MRP per unit if mentioned"),
  sellingPrice: z.number().nonnegative().optional().describe("Selling price per unit if mentioned"),
  expiryDate: z.string().optional().describe("YYYY-MM-DD if expiry date is spoken"),
  bulkPackSizeKg: z.number().positive().optional().describe("If buying a bulk sack/peti, weight in kg e.g. 50"),
});

export const VoiceCommandSchema = z.object({
  intent: VoiceIntentSchema,
  confidence: z.number().min(0).max(1).describe("Confidence 0-1 in understanding the command"),
  needsClarification: z.boolean().default(false),
  clarificationQuestion: z.string().optional().describe("Short Hindi/Hinglish question if confidence < 0.75 or ambiguous"),
  customerName: z.string().optional().describe("Customer name if mentioned, e.g. Ramesh"),
  supplierName: z.string().optional().describe("Supplier name if mentioned, e.g. Gupta Traders"),
  supplierPhone: z.string().optional().describe("Supplier phone number if spoken when adding a supplier"),
  items: z.array(VoiceItemSchema).default([]),
  amount: z.number().nonnegative().optional().describe("Direct rupee amount for payment, expense, or QR"),
  discountPercent: z.number().min(1).max(90).optional().describe("Discount percentage if applying clearance discount"),
  navigationAction: z
    .enum([
      "counter",
      "pos",
      "inventory",
      "suppliers",
      "reports",
      "night_mode",
      "morning_mode",
      "lang_te",
      "lang_hi",
      "bill_scan",
      "wispr_batch",
      "voice_guard",
      "export_csv",
    ])
    .optional()
    .describe("App navigation or UI action if user asks to open a page, switch theme/language, or export"),
  paymentMode: z.enum(["CASH", "UPI"]).optional(),
  note: z.string().optional().describe("Reason for expense or extra note"),
  spokenReply: z.string().describe("Short, natural Hinglish confirmation or answer to speak back via TTS"),
});

export type VoiceCommandPayload = z.infer<typeof VoiceCommandSchema>;
