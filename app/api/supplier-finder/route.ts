import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 30;

interface NominatimPlace {
  place_id: number;
  name?: string;
  display_name: string;
  class?: string;
  type?: string;
  address?: {
    suburb?: string;
    neighbourhood?: string;
    city?: string;
    town?: string;
    state_district?: string;
  };
  extratags?: {
    phone?: string;
    "contact:phone"?: string;
    "contact:mobile"?: string;
  };
}

const EXCLUDED_TYPES = new Set([
  "bus_stop",
  "station",
  "jewelry",
  "clothes",
  "electronics",
  "hardware",
  "atm",
]);

async function searchOsm(q: string): Promise<NominatimPlace[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&extratags=1&limit=10&countrycodes=in&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "KiranaVoice-Hackathon/1.0 (contact@kiranavoice.app)",
    },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) return [];
  return (await res.json()) as NominatimPlace[];
}

export async function GET(req: NextRequest) {
  try {
    const city = req.nextUrl.searchParams.get("city")?.trim() || "Hyderabad";
    const query = req.nextUrl.searchParams.get("q")?.trim() || "";

    const searchQueries = [
      `wholesale ${city}`,
      query && !query.toLowerCase().includes("kirana")
        ? `${query} wholesale ${city}`
        : `supermarket ${city}`,
    ];

    const batches = await Promise.all(searchQueries.map(searchOsm));
    const combined = batches.flat();
    const seen = new Set<string>();

    const results = combined
      .filter((p) => {
        if (EXCLUDED_TYPES.has(p.type || "")) return false;
        const name = (p.name || p.display_name.split(",")[0] || "").trim();
        if (!name || name.length < 3) return false;
        if (name.toLowerCase() === "wholesale market") return false;
        const key = name.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return p.class === "shop" || p.class === "amenity" || /wholesale|mart|traders|store|bazaar/i.test(name);
      })
      .map((p) => {
        const name = (p.name || p.display_name.split(",")[0]).trim();
        const phoneRaw =
          p.extratags?.phone ||
          p.extratags?.["contact:phone"] ||
          p.extratags?.["contact:mobile"] ||
          "";
        const area =
          p.address?.suburb ||
          p.address?.neighbourhood ||
          p.address?.city ||
          p.address?.town ||
          city;
        return {
          id: String(p.place_id),
          name,
          category: p.type || p.class || "wholesale",
          phone: phoneRaw.replace(/[^\d+]/g, ""),
          area,
        };
      })
      .slice(0, 10);

    return NextResponse.json({
      city,
      results,
    });
  } catch {
    return NextResponse.json({
      results: [],
      error: "Live directory busy. Use IndiaMART / TradeIndia links below.",
    });
  }
}
