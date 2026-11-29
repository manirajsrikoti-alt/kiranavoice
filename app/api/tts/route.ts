import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const { text, languageCode = "hi-IN" } = (await req.json()) as {
      text?: string;
      languageCode?: string;
    };

    if (!text?.trim()) {
      return NextResponse.json({ error: "Missing text" }, { status: 400 });
    }

    const apiKey = process.env.SARVAM_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { fallback: true, reason: "SARVAM_API_KEY not set" },
        { status: 200 }
      );
    }

    const res = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        text: text.slice(0, 450),
        target_language_code: languageCode,
        speaker: "shubh",
        model: "bulbul:v3",
        pace: 1.12,
        output_audio_codec: "mp3",
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { fallback: true, reason: `Sarvam HTTP ${res.status}` },
        { status: 200 }
      );
    }

    const data = (await res.json()) as { audios?: string[] };
    const audioBase64 = data.audios?.[0];
    if (!audioBase64) {
      return NextResponse.json(
        { fallback: true, reason: "No audio returned" },
        { status: 200 }
      );
    }

    return NextResponse.json({ audioBase64, mimeType: "audio/mpeg" });
  } catch {
    return NextResponse.json({ fallback: true }, { status: 200 });
  }
}
