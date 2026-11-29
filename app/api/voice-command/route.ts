import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";
import { generateText, Output } from "ai";
import { createAmazonBedrock } from "@ai-sdk/amazon-bedrock";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { VoiceCommandPayload, VoiceCommandSchema } from "@/lib/types";

export const maxDuration = 30;

const bedrock = createAmazonBedrock({
  region: process.env.AWS_REGION || "us-east-1",
  credentialProvider: fromNodeProviderChain(),
});

const WHISPER_PROMPT =
  "udhaar, khata, chini, shakkar, sakkara, panchadara, tel, noone, nune, biyyam, kandi pappu, paalu, pindi, peti, galla, MRP, Amul butter, Parle-G, Aashirvaad atta, Sona Masoori rice, paav, paavu, aadha, ara, sawa, dedh, okaatinnara, dhai, rendunnara, oka, rendu, moodu, kilo, litre, rupaye, rupayalu, jama, baki, baaki, raasko, veyyi, ichindu, ichindi, kattindu, samanlu, kiranam, lekkalu, Gupta Traders, Sri Balaji";

const SYSTEM_PROMPT = `You are KiranaVoice NLU, an expert Indian kirana store counter assistant.
Convert noisy code-mixed Hinglish, Telangana Telugu (Tenglish + Deccani), or Indian-English shopkeeper speech into structured JSON.

Rules:
1. Indian & Telangana fractional numbers:
   - Hindi: paav=0.25, aadha=0.5, sawa=1.25, dedh=1.5, dhai=2.5.
   - Telangana Telugu: paavu=0.25, ara/ardha=0.5, oka/okati=1, okaatinnara=1.5, rendu=2, rendunnara=2.5, moodu=3, nalugu=4, aidu=5.
2. Telangana / Deccani Kirana terms:
   - sakkara/panchadara = Sugar, noone/nune = Cooking Oil, biyyam = Rice, kandi pappu/pappu = Toor Dal, pindi = Atta, paalu = Milk.
   - "khata lo raasko / veyyi / rayi" or "baaki/appu" = SALE_UDHAAR.
   - "dabbulu ichindu / ichindi / kattindu / jama chesindu" = PAYMENT_RECEIVED.
   - "baaki entha?" = QUERY_CUSTOMER_UDHAAR.
   - "lekkalu / galla entha / ivala hisab" = QUERY_ANALYTICS.
3. Intents:
   - SALE_UDHAAR: Customer buying on credit OR adding a direct rupee udhaar amount on a customer's name ("Ramesh ke khate mein 2 kilo chini likh do", "Lakshmi Garu khata lo rendu kilo sakkara raasko", "add 1500 udhaar on Priya", "Rahul ke khate mein 1500 rupaye likh do"). If no specific items are named and only a rupee amount is given, set items=[] and set amount to that rupee number.
   - SALE_CASH / SALE_UPI: Immediate cash or UPI sale (items or direct amount).
   - PAYMENT_RECEIVED: Customer paying back udhaar ("Lakshmi Garu ne 500 rupaye UPI se jama kiye", "Ramesh 500 rupayalu kattindu").
   - PURCHASE_STOCK: Wholesale delivery from supplier ("Gupta Traders se 20 Amul butter aaya, cost 48, MRP 56, expiry 20 December"). Convert spoken dates to YYYY-MM-DD assuming the current date's year unless past, then next year. If bulk sack/peti weight is spoken ("1 peti 50 kilo chawal cost 2200"), set qty=1, bulkPackSizeKg=50, costPrice=2200.
   - EXPENSE: Money taken out of cash box ("Galla se 200 rupaye chai-paani ke nikale").
   - QUERY_SUPPLIER: Asking last supplier or rate ("Chini ka last supplier aur rate kya tha?").
   - QUERY_CUSTOMER_UDHAAR: Asking customer balance ("Ramesh ka total kitna hua?", "Ramesh baaki entha?").
   - QUERY_ANALYTICS: Asking daily galla/hisab/profit ("aaj ka hisab batao", "Ivala galla lekkalu entha?").
   - QUERY_BRIEFING: Asking for morning/closing shop briefing ("aaj ka briefing sunao", "subah ka summary batao", "ivala morning report cheppu").
   - SHOW_QR: Asking to show UPI QR or bill for a customer or amount ("Ramesh Sharma ka QR dikhao", "250 rupaye ka QR dikhao", "Lakshmi Garu QR chupinchu").
   - APPLY_DISCOUNT: Applying clearance discount on an expiring item ("Bread par 20% discount laga do", "Amul butter pe 15 percent off karo"). Set discountPercent and items[0].name.
   - NAVIGATE_ACTION: User asks to open a page/tab, switch theme/language, or trigger a UI tool ("take me to inventory", "open quick pos billing", "open pos", "open reports", "show suppliers", "go back to counter", "switch to night mode", "morning mode", "switch to telugu", "open bill scan", "open wispr batch", "export csv"). Set navigationAction accordingly (use "pos" for billing/POS pad).
   - ADD_SUPPLIER: User asks to add a new wholesale supplier ("Naya supplier add karo Balaji Agencies phone 9848011223"). Set supplierName and supplierPhone.
4. If the transcript is ambiguous (e.g. unclear number/item in an actual shop command), set needsClarification=true and ask a short question in the active language.
5. If the transcript is background customer chatter, murmuring, or casual talk with NO clear kirana sale, udhaar, payment, stock purchase, expense, or store query, set intent="UNKNOWN", needsClarification=false, and spokenReply="".
6. Write spokenReply in natural Telangana Tenglish if active language is te-IN (or if the user spoke Telugu), otherwise in natural Hinglish.`;

const SARVAM_KEYTERMS = [
  "udhaar",
  "khata",
  "chini",
  "sakkara",
  "panchadara",
  "noone",
  "biyyam",
  "pappu",
  "galla",
  "raasko",
  "Ramesh",
  "Lakshmi",
  "Gupta Traders",
  "Amul butter",
  "inventory",
  "suppliers",
  "reports",
  "counter",
  "bill scan",
  "night mode",
  "morning mode",
];

async function transcribeWithSarvam(
  audioFile: File,
  activeLanguage: string
): Promise<string | null> {
  const sarvamKey = process.env.SARVAM_API_KEY;
  if (!sarvamKey) return null;

  for (const useV4 of [true, false]) {
    try {
      const sarvamForm = new FormData();
      sarvamForm.append("file", audioFile, audioFile.name || "voice.wav");
      sarvamForm.append("model", useV4 ? "saaras:v4" : "saaras:v3");
      sarvamForm.append("mode", "codemix");
      sarvamForm.append("language_code", activeLanguage);
      if (useV4) {
        sarvamForm.append("keyterms", JSON.stringify(SARVAM_KEYTERMS));
      }

      const res = await fetch("https://api.sarvam.ai/speech-to-text", {
        method: "POST",
        headers: {
          "api-subscription-key": sarvamKey,
        },
        body: sarvamForm,
        signal: AbortSignal.timeout(12000),
      });

      if (!res.ok) {
        console.warn(`Sarvam STT (${useV4 ? "v4" : "v3"}) HTTP ${res.status}`);
        continue;
      }

      const data = (await res.json()) as { transcript?: string };
      const text = data.transcript?.trim() || "";
      if (text) return text;
    } catch (err) {
      console.warn(`Sarvam STT (${useV4 ? "v4" : "v3"}) failed:`, err);
    }
  }
  return null;
}

async function transcribeWithGroq(
  audioFile: File,
  activeLanguage: string
): Promise<{ transcript: string; lowAsrConfidence: boolean }> {
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) {
    throw new Error("Neither SARVAM_API_KEY nor GROQ_API_KEY succeeded");
  }

  // Map language code to Whisper 2-letter code
  const langMap: Record<string, string> = {
    "te-IN": "te", "ta-IN": "ta", "kn-IN": "kn", "ml-IN": "ml",
    "mr-IN": "mr", "bn-IN": "bn", "gu-IN": "gu", "pa-IN": "pa",
    "or-IN": "or", "en-IN": "en",
  };
  const whisperLang = langMap[activeLanguage] ?? "hi";

  const groq = new Groq({ apiKey: groqKey });
  const transcription = await groq.audio.transcriptions.create({
    file: audioFile,
    model: "whisper-large-v3",
    language: whisperLang,
    temperature: 0,
    response_format: "verbose_json",
    prompt: WHISPER_PROMPT,
  });

  const transcript = transcription.text?.trim() || "";
  let lowAsrConfidence = false;
  const segments = (
    transcription as unknown as {
      segments?: Array<{ avg_logprob?: number; no_speech_prob?: number }>;
    }
  ).segments;
  if (segments && segments.length > 0) {
    const avgLogProb =
      segments.reduce((s, seg) => s + (seg.avg_logprob ?? 0), 0) /
      segments.length;
    if (avgLogProb < -1.1) {
      lowAsrConfidence = true;
    }
  }

  return { transcript, lowAsrConfidence };
}

function tryFastNavParse(
  transcript: string,
  activeLanguage: string
): VoiceCommandPayload | null {
  const t = transcript.toLowerCase().trim();
  const isTe = activeLanguage === "te-IN";

  // Only match clear navigation/UI commands without numbers/items so billing sentences still hit NLU
  const hasDigits = /\d/.test(t);
  if (hasDigits) return null;

  const navMap: Array<{
    patterns: string[];
    action: NonNullable<VoiceCommandPayload["navigationAction"]>;
    replyHi: string;
    replyTe: string;
  }> = [
    {
      patterns: ["inventory", "stock list", "stock page"],
      action: "inventory",
      replyHi: "Inventory khol diya hai.",
      replyTe: "Inventory open chesamu.",
    },
    {
      patterns: ["quick pos", "pos billing", "open pos", "billing pad", "open billing"],
      action: "pos",
      replyHi: "Quick POS Billing khol diya hai.",
      replyTe: "Quick POS Billing open chesamu.",
    },
    {
      patterns: ["supplier", "suppliers", "wholesaler"],
      action: "suppliers",
      replyHi: "Suppliers khol diya hai.",
      replyTe: "Suppliers open chesamu.",
    },
    {
      patterns: ["report", "reports", "analytics", "power bi", "charts"],
      action: "reports",
      replyHi: "Reports khol diya hai.",
      replyTe: "Reports open chesamu.",
    },
    {
      patterns: ["counter", "home page", "khata page", "main page"],
      action: "counter",
      replyHi: "Counter khol diya hai.",
      replyTe: "Counter open chesamu.",
    },
    {
      patterns: ["night mode", "dark mode"],
      action: "night_mode",
      replyHi: "Night mode on ho gaya.",
      replyTe: "Night mode on chesamu.",
    },
    {
      patterns: ["morning mode", "light mode", "day mode"],
      action: "morning_mode",
      replyHi: "Morning mode on ho gaya.",
      replyTe: "Morning mode on chesamu.",
    },
    {
      patterns: ["switch to telugu", "telugu mode"],
      action: "lang_te",
      replyHi: "Telangana Telugu mode on chesamu.",
      replyTe: "Telangana Telugu mode on chesamu.",
    },
    {
      patterns: ["switch to hinglish", "switch to hindi", "hindi mode", "hinglish mode"],
      action: "lang_hi",
      replyHi: "Hinglish mode on ho gaya.",
      replyTe: "Hinglish mode on ho gaya.",
    },
    {
      patterns: ["bill scan", "scan bill", "camera bill"],
      action: "bill_scan",
      replyHi: "Bill scan khol diya hai.",
      replyTe: "Bill scan open chesamu.",
    },
    {
      patterns: ["wispr batch", "batch note"],
      action: "wispr_batch",
      replyHi: "Wispr batch khol diya hai.",
      replyTe: "Wispr batch open chesamu.",
    },
    {
      patterns: ["voice guard", "voiceprint"],
      action: "voice_guard",
      replyHi: "Voice guard khol diya hai.",
      replyTe: "Voice guard open chesamu.",
    },
    {
      patterns: ["export csv", "download csv"],
      action: "export_csv",
      replyHi: "Inventory CSV download ho rahi hai.",
      replyTe: "Inventory CSV download avutundi.",
    },
  ];

  const isNavPhrase =
    /\b(open|go to|take me|show|switch|kholo|khol|dikhao|jao|vellu|chupinchu|export|download|mode)\b/.test(
      t
    ) || t.split(/\s+/).length <= 3;

  if (isNavPhrase) {
    for (const entry of navMap) {
      if (entry.patterns.some((p) => t.includes(p))) {
        return {
          intent: "NAVIGATE_ACTION",
          confidence: 0.98,
          needsClarification: false,
          items: [],
          navigationAction: entry.action,
          spokenReply: isTe ? entry.replyTe : entry.replyHi,
        };
      }
    }
  }

  if (/\b(briefing|morning report|subah ka summary)\b/.test(t)) {
    return {
      intent: "QUERY_BRIEFING",
      confidence: 0.96,
      needsClarification: false,
      items: [],
      spokenReply: "",
    };
  }

  return null;
}

async function parseWithGroqFast(
  promptText: string
): Promise<VoiceCommandPayload | null> {
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) return null;

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${groqKey}`,
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        temperature: 0,
        reasoning_effort: "low",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `${SYSTEM_PROMPT}\n\nRespond ONLY with valid JSON matching these keys:
{
  "intent": "SALE_UDHAAR"|"SALE_CASH"|"SALE_UPI"|"PAYMENT_RECEIVED"|"PURCHASE_STOCK"|"EXPENSE"|"QUERY_SUPPLIER"|"QUERY_CUSTOMER_UDHAAR"|"QUERY_ANALYTICS"|"QUERY_BRIEFING"|"SHOW_QR"|"APPLY_DISCOUNT"|"NAVIGATE_ACTION"|"ADD_SUPPLIER"|"UNKNOWN",
  "confidence": number (0-1),
  "needsClarification": boolean,
  "clarificationQuestion"?: string,
  "customerName"?: string,
  "supplierName"?: string,
  "supplierPhone"?: string,
  "items": [{"name": string, "qty": number, "unit": string, "costPrice"?: number, "mrp"?: number, "sellingPrice"?: number, "expiryDate"?: string, "bulkPackSizeKg"?: number}],
  "amount"?: number,
  "discountPercent"?: number,
  "navigationAction"?: "counter"|"pos"|"inventory"|"suppliers"|"reports"|"night_mode"|"morning_mode"|"lang_te"|"lang_hi"|"bill_scan"|"wispr_batch"|"voice_guard"|"export_csv",
  "paymentMode"?: "CASH"|"UPI",
  "note"?: string,
  "spokenReply": string
}`,
          },
          { role: "user", content: promptText },
        ],
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) return null;
    const parsedJson = JSON.parse(raw);
    const validated = VoiceCommandSchema.safeParse(parsedJson);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}

const INDIAN_LANGS = ["hi-IN","te-IN","ta-IN","kn-IN","ml-IN","mr-IN","bn-IN","gu-IN","pa-IN","or-IN","en-IN"] as const;
type IndianLang = typeof INDIAN_LANGS[number];
function isIndianLang(s: string): s is IndianLang { return (INDIAN_LANGS as readonly string[]).includes(s); }

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let transcript = "";
    let lowAsrConfidence = false;
    let activeLanguage: IndianLang = "hi-IN";
    let contextHint = "";
    let conversationHistory: Array<{ role: "user" | "assistant"; content: string }> = [];
    let asrEngine: "sarvam" | "groq" | "text" = "text";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const langField = formData.get("language");
      if (typeof langField === "string" && isIndianLang(langField)) {
        activeLanguage = langField;
      }
      const ctxField = formData.get("context");
      if (typeof ctxField === "string") {
        contextHint = ctxField;
      }
      const histField = formData.get("history");
      if (typeof histField === "string") {
        try { conversationHistory = JSON.parse(histField) || []; } catch { /* ignore */ }
      }
      const audioFile = formData.get("audio");
      if (!(audioFile instanceof File)) {
        return NextResponse.json(
          { error: "Missing audio file" },
          { status: 400 }
        );
      }

      const sarvamTranscript = await transcribeWithSarvam(audioFile, activeLanguage);
      if (sarvamTranscript) {
        transcript = sarvamTranscript;
        asrEngine = "sarvam";
      } else {
        const groqResult = await transcribeWithGroq(audioFile, activeLanguage);
        transcript = groqResult.transcript;
        lowAsrConfidence = groqResult.lowAsrConfidence;
        asrEngine = "groq";
      }
    } else {
      const body = (await req.json()) as {
        text?: string;
        language?: string;
        context?: string;
        history?: Array<{ role: "user" | "assistant"; content: string }>;
      };
      transcript = body.text?.trim() || "";
      if (typeof body.language === "string" && isIndianLang(body.language)) {
        activeLanguage = body.language;
      }
      if (typeof body.context === "string") {
        contextHint = body.context;
      }
      if (Array.isArray(body.history)) {
        conversationHistory = body.history;
      }
    }

    if (!transcript) {
      return NextResponse.json(
        { error: "Empty speech transcript. Please try speaking again." },
        { status: 400 }
      );
    }

    const fastResult = tryFastNavParse(transcript, activeLanguage);
    if (fastResult) {
      return NextResponse.json({
        transcript,
        asrEngine,
        nluEngine: "fast-local",
        parsed: fastResult,
      });
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    // Build conversation context string from prior turns
    const historyStr = conversationHistory.length > 0
      ? "\nPrior conversation (most recent last):\n" +
        conversationHistory.map((t) => `${t.role === "user" ? "User" : "Assistant"}: ${t.content}`).join("\n") +
        "\n"
      : "";
    const fullPrompt = `Current date: ${todayStr}\nActive language mode: ${activeLanguage}\nLow ASR confidence flag: ${lowAsrConfidence}\n${contextHint ? `Store catalog & customers:\n${contextHint}\n` : ""}${historyStr}Transcript: "${transcript}"`;

    const groqParsed = await parseWithGroqFast(fullPrompt);
    if (groqParsed) {
      return NextResponse.json({
        transcript,
        asrEngine,
        nluEngine: "groq-fast",
        parsed: groqParsed,
      });
    }

    const modelId =
      process.env.BEDROCK_MODEL_ID || "us.amazon.nova-lite-v1:0";

    const { output } = await generateText({
      model: bedrock(modelId),
      output: Output.object({ schema: VoiceCommandSchema }),
      system: SYSTEM_PROMPT,
      prompt: fullPrompt,
    });

    return NextResponse.json({
      transcript,
      asrEngine,
      nluEngine: "bedrock",
      parsed: output,
    });
  } catch (err) {
    console.error("voice-command error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to process voice command";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
