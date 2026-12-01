import { NextRequest, NextResponse } from "next/server";
import { generateText, Output } from "ai";
import { createAmazonBedrock } from "@ai-sdk/amazon-bedrock";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { z } from "zod";
import { VoiceItemSchema } from "@/lib/types";

export const maxDuration = 30;

const bedrock = createAmazonBedrock({
  region: process.env.AWS_REGION || "us-east-1",
  credentialProvider: fromNodeProviderChain(),
});

const BillScanSchema = z.object({
  supplierName: z.string().optional().describe("Wholesaler or distributor name on the bill"),
  items: z.array(VoiceItemSchema).describe("All line items visible on the wholesale bill/parchi"),
  totalAmount: z.number().nonnegative().optional(),
  spokenReply: z.string().describe("Short natural confirmation of how many items were read"),
});

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const imageFile = formData.get("image");
    const note = formData.get("note");
    const lang = formData.get("language");

    if (!(imageFile instanceof File)) {
      return NextResponse.json({ error: "Missing bill image" }, { status: 400 });
    }

    if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
      return NextResponse.json({
        error: "Bill scan API key not set (set AWS_ACCESS_KEY_ID & AWS_SECRET_ACCESS_KEY in .env).",
      });
    }

    const bytes = new Uint8Array(await imageFile.arrayBuffer());
    const mediaType = imageFile.type?.startsWith("image/")
      ? imageFile.type
      : "image/jpeg";
    const activeLanguage = lang === "te-IN" ? "te-IN" : "hi-IN";
    const modelId = process.env.BEDROCK_MODEL_ID || "us.amazon.nova-lite-v1:0";

    const { output } = await generateText({
      model: bedrock(modelId),
      output: Output.object({ schema: BillScanSchema }),
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `You are KiranaVoice Bill Scanner. Extract all wholesale kirana items, quantities, units (kg, L, pcs, pkt, peti), costPrice per unit, MRP per unit, and supplier name from this wholesale bill/parchi photo.
${typeof note === "string" && note.trim() ? `Shopkeeper voice/text note: "${note.trim()}"\n` : ""}Active language: ${activeLanguage}. Write spokenReply in ${activeLanguage === "te-IN" ? "Telangana Tenglish" : "Hinglish"}.`,
            },
            {
              type: "file",
              data: bytes,
              mediaType,
            },
          ],
        },
      ],
    });

    return NextResponse.json({ bill: output });
  } catch (err) {
    console.error("bill-scan error:", err);
    const message = err instanceof Error ? err.message : "Failed to scan bill";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
