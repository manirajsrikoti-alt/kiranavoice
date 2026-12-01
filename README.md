# KiranaVoice — Hands-Free Kirana Counter & Udhaar Manager

> Built for the **Scaler × Wispr Flow Hackathon ("India Runs on Voice")**

**KiranaVoice** is a mobile-first, voice-first shop manager for neighborhood kirana and general store owners in Tier-2 and Tier-3 India. It turns natural, code-mixed **Hinglish** and **Telangana Telugu (Tenglish + Deccani)** speech into structured billing, customer credit (*udhaar / baaki*), wholesale purchase margins, expiry alerts, and daily cash-box (*galla*) reconciliation—without touching a keyboard.

---

## Why Voice Comes First

During peak morning (8–11 AM) and evening (6–9 PM) rush hours, a kirana owner's hands are constantly occupied weighing loose grains, packing oily packets, and handling cash while keeping eyes on walk-in customers. Typing SKU codes, batch expiry dates, or credit entries into a traditional English POS app breaks counter speed—forcing shopkeepers back to paper *khata* books and causing 10–15% margin leakage.

**Voice is not a wrapper here; it is the only practical counter interface.**

---

## Key Features

- **Bilingual Code-Mixed Counter (`Hinglish` | `తెలుగు (TS)`):**
  - Understands Indian & Telangana fractions (`paav`, `paavu`, `aadha`, `ara`, `dedh`, `okaatinnara`, `dhai`, `rendunnara`) and local trade terms (`khata`, `udhaar`, `baaki`, `raasko`, `galla`, `peti`, `sakkara`, `noone`, `biyyam`).
- **Crowded-Shop Noise & Murmur Protection:**
  - **Silero VAD (`@ricky0123/vad-web` v5):** Hands-free Auto-VAD mode filters steady shop/street noise and auto-submits when the shopkeeper pauses.
  - **Near-Field RMS Loudness Gate:** Drops low-amplitude background chatter locally in the browser before making any API call.
  - **Optional Wake-Word Gate:** Ignores speech unless prefixed with `"khata"`, `"munshi"`, or `"kirana"`.
  - **Authorized-Speaker Voice Guard (`lib/voiceprint.ts`):** Enrolls 20-dimensional acoustic voiceprints for `Owner` / `Worker` profiles so random customer chatter cannot alter the ledger.
- **Wispr Flow / Batch Note Mode (`/api/voice-batch`):**
  - Paste or dictate a multi-line end-of-day note or Wispr Notetaker transcript and log multiple sales, udhaar entries, wholesale arrivals, and expenses in one pass.
- **Real-World Edge Cases Handled:**
  - **Duplicate Customer Disambiguation:** Detects multiple `"Ramesh"` accounts (`Ramesh Sharma` vs. `Ramesh Verma`) and prompts with last-4 phone digits and current balance before committing.
  - **5-Second Undo Snapshot:** Every voice entry flashes a confirmation card with a 5-second **Undo** button.
  - **Wholesale Cost vs. MRP & Expiry Alerts:** Logs supplier dues, converts bulk sacks (`50 kg`) into per-kg margins, flags items expiring within 10 days, and surfaces 45-day dead stock.
  - **1-Tap WhatsApp (`wa.me`) Actions:** Send udhaar payment reminders to customers or low-stock reorder lists to suppliers directly via WhatsApp.
  - **Teach Name:** Add custom regional item aliases on the fly (`fuse.js` fuzzy matching).

---

## Architecture & Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend & State** | Next.js 16 (App Router), React 19, Tailwind CSS 4, Zustand (`localStorage`), `fuse.js`, `lucide-react` |
| **In-Browser VAD & Voiceprint** | `@ricky0123/vad-web` (Silero v5), `onnxruntime-web`, Web Audio `AnalyserNode`, 20-dim acoustic voiceprint |
| **Speech-to-Text (ASR)** | **Sarvam AI** (`saaras:v3`, `mode: "codemix"`, `hi-IN` / `te-IN`) with automatic **Groq** (`whisper-large-v3`) fallback |
| **Structured NLU** | **AWS Bedrock** (`us.amazon.nova-lite-v1:0` via `@ai-sdk/amazon-bedrock` + Vercel `ai` SDK `Output.object` + `zod`) |
| **Text-to-Speech (TTS)** | **Sarvam AI** (`bulbul:v3`, speaker `shubh`) with browser `window.speechSynthesis` fallback |

---

## Docker Quickstart (No API Keys Required for UI/POS)

```bash
docker compose up --build
```
Then open [http://localhost:3000](http://localhost:3000). The app loads the full Counter, Quick POS, Inventory, Suppliers, Reports, and Offline PWA with demo seed data even without a `.env` file (features requiring external AI keys display a clean `"API key not set"` message).

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   Fill in your keys in `.env.local` (all keys are optional for running the UI/POS locally):
   - `SARVAM_API_KEY`, `GROQ_API_KEY`
   - `AWS_REGION`, `BEDROCK_MODEL_ID`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) (recommended: mobile viewport `390×844` or HTTPS on a phone).

---

## Sample Voice Commands to Try

- **Hinglish Udhaar (Duplicate-Name Disambiguation):** `"Ramesh ke khate mein 2 kilo chini aur 1 litre tel likh do"`
- **Telangana Telugu Udhaar:** `"Lakshmi Garu khata lo rendu kilo sakkara, oka litre noone raasko"`
- **Wholesale + Expiry:** `"Gupta Traders se 20 Amul butter aaya, cost 48, MRP 56, expiry 20 December"`
- **UPI Settlement:** `"Lakshmi Garu ne 500 rupaye UPI se jama kiye"`
- **Supplier Recall:** `"Chini ka last supplier aur rate kya tha?"`
- **Galla Expense & Closing:** `"Galla se 200 rupaye chai-paani ke nikale aur aaj ka hisab batao"`
