import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 30;

interface OverpassElement {
  id: number;
  tags?: {
    name?: string;
    phone?: string;
    "contact:phone"?: string;
    "contact:mobile"?: string;
    "addr:street"?: string;
    "addr:suburb"?: string;
    "addr:city"?: string;
    shop?: string;
    amenity?: string;
  };
}

export async function GET(req: NextRequest) {
  try {
    const city = req.nextUrl.searchParams.get("city")?.trim() || "Hyderabad";
    const query = req.nextUrl.searchParams.get("q")?.trim() || "";

    // 1. Geocode the Indian city/town via OpenStreetMap Nominatim
    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(city)}`,
      {
        headers: {
          "User-Agent": "KiranaVoice-Hackathon/1.0 (contact@kiranavoice.app)",
        },
        signal: AbortSignal.timeout(7000),
      }
    );

    if (!nomRes.ok) {
      return NextResponse.json({
        city,
        results: [],
        error: "Location lookup busy. Try IndiaMART / TradeIndia links below.",
      });
    }

    const places = (await nomRes.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
    }>;

    if (!places.length) {
      return NextResponse.json({
        city,
        results: [],
        error: `Could not locate "${city}" in India.`,
      });
    }

    const { lat, lon, display_name } = places[0];

    // 2. Query Overpass API within 8km radius for wholesale / cash-and-carry / markets
    const overpassQuery = `
      [out:json][timeout:10];
      (
        node["shop"~"wholesale|supermarket|general|department_store"](around:8000,${lat},${lon});
        way["shop"~"wholesale|supermarket"](around:8000,${lat},${lon});
        node["amenity"="marketplace"](around:8000,${lat},${lon});
      );
      out body 25;
    `;

    const overRes = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "KiranaVoice-Hackathon/1.0",
      },
      body: `data=${encodeURIComponent(overpassQuery)}`,
      signal: AbortSignal.timeout(10000),
    });

    if (!overRes.ok) {
      return NextResponse.json({
        city: display_name,
        results: [],
        error: "Overpass directory busy. Use IndiaMART search link below.",
      });
    }

    const data = (await overRes.json()) as { elements?: OverpassElement[] };
    const seen = new Set<string>();
    const results = (data.elements || [])
      .filter((el) => el.tags?.name)
      .map((el) => {
        const tags = el.tags!;
        const phoneRaw =
          tags.phone || tags["contact:phone"] || tags["contact:mobile"] || "";
        const area = [tags["addr:suburb"], tags["addr:street"], tags["addr:city"]]
          .filter(Boolean)
          .join(", ");
        return {
          id: String(el.id),
          name: tags.name!,
          category: tags.shop || tags.amenity || "wholesale",
          phone: phoneRaw.replace(/[^\d+]/g, ""),
          area: area || city,
        };
      })
      .filter((item) => {
        const key = item.name.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        if (query) {
          return (
            key.includes(query.toLowerCase()) ||
            item.category.includes(query.toLowerCase())
          );
        }
        return true;
      })
      .slice(0, 10);

    return NextResponse.json({
      city: display_name,
      results,
    });
  } catch {
    return NextResponse.json({
      results: [],
      error: "Live directory timed out. Use IndiaMART / TradeIndia links below.",
    });
  }
}
