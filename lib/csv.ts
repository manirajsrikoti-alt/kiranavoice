import { InventoryItem } from "./types";

function escapeCsvField(val: string | number | undefined): string {
  const s = val === undefined ? "" : String(val);
  return s.includes(",") || s.includes('"') || s.includes("\n")
    ? `"${s.replace(/"/g, '""')}"`
    : s;
}

export function inventoryToCsv(items: InventoryItem[]): string {
  const headers = [
    "skuId",
    "canonicalName",
    "aliases",
    "unitType",
    "costPrice",
    "mrp",
    "sellingPrice",
    "stockQty",
    "lowStockThreshold",
    "expiryDate",
    "supplierId",
    "lastSoldDate",
  ];
  const rows = items.map((i) =>
    [
      i.skuId,
      i.canonicalName,
      i.aliases.join("|"),
      i.unitType,
      i.costPrice,
      i.mrp,
      i.sellingPrice,
      i.stockQty,
      i.lowStockThreshold,
      i.expiryDate || "",
      i.supplierId,
      i.lastSoldDate,
    ]
      .map(escapeCsvField)
      .join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseInventoryCsv(csvText: string): InventoryItem[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const today = new Date().toISOString().slice(0, 10);
  const validUnits = new Set(["kg", "L", "pcs", "pkt", "peti"]);
  const items: InventoryItem[] = [];

  for (let r = 1; r < lines.length; r++) {
    const cols = parseCsvLine(lines[r]);
    if (cols.length < 7 || !cols[1]) continue;
    const unit = validUnits.has(cols[3])
      ? (cols[3] as InventoryItem["unitType"])
      : "pcs";
    const costPrice = Number(cols[4]) || 0;
    const mrp = Number(cols[5]) || costPrice;
    const sellingPrice = Number(cols[6]) || mrp;
    const stockQty = Number(cols[7]) || 0;
    const lowStockThreshold = Number(cols[8]) || 5;

    items.push({
      skuId: cols[0] || `sku-${crypto.randomUUID().slice(0, 6)}`,
      canonicalName: cols[1],
      aliases: cols[2]
        ? cols[2].split("|").map((a) => a.trim().toLowerCase()).filter(Boolean)
        : [cols[1].toLowerCase()],
      unitType: unit,
      costPrice,
      mrp,
      sellingPrice,
      stockQty,
      lowStockThreshold,
      expiryDate: cols[9] || undefined,
      supplierId: cols[10] || "sup-gupta",
      lastSoldDate: cols[11] || today,
    });
  }
  return items;
}
