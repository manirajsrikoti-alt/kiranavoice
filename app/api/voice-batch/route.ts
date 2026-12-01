import { NextRequest, NextResponse } from "next/server";
import { generateText, Output } from "ai";
import { createAmazonBedrock } from "@ai-sdk/amazon-bedrock";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { z } from "zod";
import { VoiceCommandSchema } from "@/lib/types";

export const maxDuration = 30;

const bedrock = createAmazonBedrock({
  region: process.env.AWS_REGION || "us-east-1",
  credentialProvider: fromNodeProviderChain(),
});

const BatchVoiceSchema = z.object({
  commands: z
    .array(VoiceCommandSchema)
    .describe("Ordered list of distinct kirana transactions or actions extracted from the note"),
  summaryReply: z
    .string()
    .describe("Short natural Hinglish or Tenglish summary of all logged items"),
});

const BATCH_SYSTEM_PROMPT = `You are KiranaVoice Batch NLU, an expert Indian kirana store assistant.
You receive a multi-line dictated note or Wispr Notetaker transcript from a shopkeeper (in Hinglish, Telangana Telugu/Tenglish, or Indian English).
Extract EVERY distinct sale, udhaar, payment received, wholesale stock purchase, or expense as a separate item in the commands array.

Rules:
1. Indian & Telangana fractional numbers:
   - Hindi: paav=0.25, aadha=0.5, sawa=1.25, dedh=1.5, dhai=2.5.
   - Telangana Telugu: paavu=0.25, ara/ardha=0.5, oka/okati=1, okaatinnara=1.5, rendu=2, rendunnara=2.5, moodu=3, nalugu=4, aidu=5.
2. Telangana / Deccani Kirana terms:
   - sakkara/panchadara = Sugar, noone/nune = Cooking Oil, biyyam = Rice, kandi pappu/pappu = Toor Dal, pindi = Atta, paalu = Milk.
   - "khata lo raasko / veyyi / rayi" or "baaki/appu" = SALE_UDHAAR.
   - "dabbulu ichindu / ichindi / kattindu / jama chesindu" = PAYMENT_RECEIVED.
3. Convert spoken dates to YYYY-MM-DD assuming the current date's year unless past, then next year.
4. Keep each command concise and accurate. Write summaryReply in natural Telangana Tenglish if active language is te-IN, otherwise Hinglish.`;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      text?: string;
      language?: string;
      context?: string;
    };

    const noteText = body.text?.trim() || "";
    if (!noteText) {
      return NextResponse.json(
        { error: "Please dictate or paste a note first." },
        { status: 400 }
      );
    }

    if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
      return NextResponse.json({
        error: "Batch AI key not set (set AWS_ACCESS_KEY_ID & AWS_SECRET_ACCESS_KEY in .env).",
      });
    }

    const activeLanguage =
      body.language === "te-IN" || body.language === "hi-IN"
        ? body.language
        : "hi-IN";
    const contextHint = typeof body.context === "string" ? body.context : "";
    const modelId =
      process.env.BEDROCK_MODEL_ID || "us.amazon.nova-lite-v1:0";
    const todayStr = new Date().toISOString().slice(0, 10);

    const { output } = await generateText({
      model: bedrock(modelId),
      output: Output.object({ schema: BatchVoiceSchema }),
      system: BATCH_SYSTEM_PROMPT,
      prompt: `Current date: ${todayStr}\nActive language mode: ${activeLanguage}\n${contextHint ? `Store catalog & customers:\n${contextHint}\n` : ""}Batch note / transcript:\n"""\n${noteText}\n"""`,
    });

    return NextResponse.json({
      commands: output.commands,
      summaryReply: output.summaryReply,
    });
  } catch (err) {
    console.error("voice-batch error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to process batch note";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
