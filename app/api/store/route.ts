import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  SEED_CUSTOMERS,
  SEED_INVENTORY,
  SEED_SUPPLIERS,
  SEED_TRANSACTIONS,
} from "@/data/seed";
import { Customer, InventoryItem, Supplier, Transaction } from "@/lib/types";

export const maxDuration = 30;
const STORE_ID = "default-kirana";

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

function toCustomerRows(list: Customer[]) {
  return list.map((c) => ({
    id: c.id,
    store_id: STORE_ID,
    name: c.name,
    phone: c.phone,
    total_udhaar: c.totalUdhaar,
    last_txn_date: c.lastTxnDate,
  }));
}

function toSupplierRows(list: Supplier[]) {
  return list.map((s) => ({
    id: s.id,
    store_id: STORE_ID,
    name: s.name,
    phone: s.phone,
    payable_due: s.payableDue,
  }));
}

function toInventoryRows(list: InventoryItem[]) {
  return list.map((i) => ({
    sku_id: i.skuId,
    store_id: STORE_ID,
    canonical_name: i.canonicalName,
    aliases: i.aliases,
    unit_type: i.unitType,
    loose_conversion_ratio: i.looseConversionRatio ?? null,
    cost_price: i.costPrice,
    mrp: i.mrp,
    selling_price: i.sellingPrice,
    stock_qty: i.stockQty,
    low_stock_threshold: i.lowStockThreshold,
    expiry_date: i.expiryDate ?? null,
    supplier_id: i.supplierId,
    last_sold_date: i.lastSoldDate,
  }));
}

function toTransactionRows(list: Transaction[]) {
  return list.map((t) => ({
    id: t.id,
    store_id: STORE_ID,
    type: t.type,
    customer_id: t.customerId ?? null,
    customer_name: t.customerName ?? null,
    supplier_id: t.supplierId ?? null,
    supplier_name: t.supplierName ?? null,
    items: t.items,
    total_amount: t.totalAmount,
    net_profit: t.netProfit,
    note: t.note ?? null,
    timestamp: t.timestamp,
  }));
}

async function seedDatabase(sb: NonNullable<ReturnType<typeof getSupabaseAdmin>>) {
  await Promise.all([
    sb.from("kiranavoice_customers").upsert(toCustomerRows(SEED_CUSTOMERS)),
    sb.from("kiranavoice_suppliers").upsert(toSupplierRows(SEED_SUPPLIERS)),
    sb.from("kiranavoice_inventory").upsert(toInventoryRows(SEED_INVENTORY)),
    sb.from("kiranavoice_transactions").upsert(toTransactionRows(SEED_TRANSACTIONS)),
  ]);
}

export async function GET() {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({ source: "local", configured: false });
  }

  try {
    const [custRes, supRes, invRes, txnRes] = await Promise.all([
      sb.from("kiranavoice_customers").select("*").eq("store_id", STORE_ID),
      sb.from("kiranavoice_suppliers").select("*").eq("store_id", STORE_ID),
      sb.from("kiranavoice_inventory").select("*").eq("store_id", STORE_ID),
      sb
        .from("kiranavoice_transactions")
        .select("*")
        .eq("store_id", STORE_ID)
        .order("timestamp", { ascending: false })
        .limit(100),
    ]);

    if (custRes.error || supRes.error || invRes.error || txnRes.error) {
      throw new Error(
        custRes.error?.message ||
          supRes.error?.message ||
          invRes.error?.message ||
          txnRes.error?.message
      );
    }

    if (
      (custRes.data?.length ?? 0) === 0 &&
      (invRes.data?.length ?? 0) === 0
    ) {
      await seedDatabase(sb);
      return NextResponse.json({
        source: "supabase",
        configured: true,
        customers: SEED_CUSTOMERS,
        suppliers: SEED_SUPPLIERS,
        inventory: SEED_INVENTORY,
        transactions: SEED_TRANSACTIONS,
      });
    }

    const customers: Customer[] = (custRes.data || []).map((r) => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      totalUdhaar: Number(r.total_udhaar),
      lastTxnDate: r.last_txn_date,
    }));

    const suppliers: Supplier[] = (supRes.data || []).map((r) => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      payableDue: Number(r.payable_due),
    }));

    const inventory: InventoryItem[] = (invRes.data || []).map((r) => ({
      skuId: r.sku_id,
      canonicalName: r.canonical_name,
      aliases: Array.isArray(r.aliases) ? r.aliases : [],
      unitType: r.unit_type,
      looseConversionRatio: r.loose_conversion_ratio
        ? Number(r.loose_conversion_ratio)
        : undefined,
      costPrice: Number(r.cost_price),
      mrp: Number(r.mrp),
      sellingPrice: Number(r.selling_price),
      stockQty: Number(r.stock_qty),
      lowStockThreshold: Number(r.low_stock_threshold),
      expiryDate: r.expiry_date || undefined,
      supplierId: r.supplier_id,
      lastSoldDate: r.last_sold_date,
    }));

    const transactions: Transaction[] = (txnRes.data || []).map((r) => ({
      id: r.id,
      type: r.type,
      customerId: r.customer_id || undefined,
      customerName: r.customer_name || undefined,
      supplierId: r.supplier_id || undefined,
      supplierName: r.supplier_name || undefined,
      items: Array.isArray(r.items) ? r.items : [],
      totalAmount: Number(r.total_amount),
      netProfit: Number(r.net_profit),
      note: r.note || undefined,
      timestamp: r.timestamp,
    }));

    return NextResponse.json({
      source: "supabase",
      configured: true,
      customers,
      suppliers,
      inventory,
      transactions,
    });
  } catch (err) {
    console.error("Supabase GET error:", err);
    return NextResponse.json(
      { source: "local", configured: true, error: "Supabase read failed" },
      { status: 200 }
    );
  }
}

export async function POST(req: NextRequest) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({ ok: false, configured: false });
  }

  try {
    const body = (await req.json()) as {
      reset?: boolean;
      customers?: Customer[];
      suppliers?: Supplier[];
      inventory?: InventoryItem[];
      transactions?: Transaction[];
    };

    if (body.reset) {
      await Promise.all([
        sb.from("kiranavoice_transactions").delete().eq("store_id", STORE_ID),
        sb.from("kiranavoice_customers").delete().eq("store_id", STORE_ID),
        sb.from("kiranavoice_inventory").delete().eq("store_id", STORE_ID),
        sb.from("kiranavoice_suppliers").delete().eq("store_id", STORE_ID),
      ]);
      await seedDatabase(sb);
      return NextResponse.json({ ok: true, reset: true });
    }

    const ops = [];
    if (body.customers?.length) {
      ops.push(
        sb.from("kiranavoice_customers").upsert(toCustomerRows(body.customers))
      );
    }
    if (body.suppliers?.length) {
      ops.push(
        sb.from("kiranavoice_suppliers").upsert(toSupplierRows(body.suppliers))
      );
    }
    if (body.inventory?.length) {
      ops.push(
        sb.from("kiranavoice_inventory").upsert(toInventoryRows(body.inventory))
      );
    }
    if (body.transactions?.length) {
      ops.push(
        sb
          .from("kiranavoice_transactions")
          .upsert(toTransactionRows(body.transactions.slice(0, 100)))
      );
    }

    await Promise.all(ops);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Supabase POST error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
