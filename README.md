# KhataLens

**Snap your khata. Speak your udhaar. Get paid on UPI.**

KhataLens is a smart udhaar (credit) ledger for India's kirana stores. The shopkeeper keeps writing in the paper khata they already use, then takes a photo of the page, or simply speaks an entry in Tamil, Hindi, English or a mix. AI turns it into a clean digital ledger, shows who to chase for money today, and sends a polite WhatsApp reminder in the customer's own language with a UPI link that has the amount pre-filled.

Built solo in 48 hours for **Rack It Up 2026** (theme: *Local Business & Commerce*).

- **Live app:** https://khatalens-app.vercel.app
- **Try it in 30 seconds:** open the link, tap **Explore with a demo shop**, then **Scan khata page → Try a sample page**.

## Who it's for

India has over 1 crore kirana stores, and most of them still run credit on a paper notebook. Pending udhaar is real money stuck with neighbours, and chasing it is awkward. Existing ledger apps ask the shopkeeper to type every entry on a phone during a busy counter rush, so many go back to paper. KhataLens works the other way round: **keep the paper habit, let the phone read it.**

## What it does

| | Feature | How |
|---|---|---|
| 📷 | **Scan a khata page or bill** | Photo of a handwritten page (Tamil, Hindi, English, mixed) or a printed bill → names, items, amounts, credit vs paid. |
| 🎙️ | **Speak an entry** | "Ravi rendu kilo arisi, oru litre ennai, 240 rupees udhaar" → one credit entry for Ravi with items. Works with Tanglish and Hinglish. |
| ⌨️ | **Type it** | One line in any language, same AI parsing. |
| ✅ | **Review before saving** | Every line is shown for a quick check. Names are matched to existing customers (Gemini + an offline fuzzy matcher); unclear lines are flagged. |
| 🎯 | **Chase today** | Customers ranked by amount × days waiting, so the shopkeeper knows who to ask first. |
| 💬 | **WhatsApp reminder** | Polite message in Tamil, Hindi or English with a link to a pay page. |
| 💸 | **UPI pay page + QR** | The customer opens the link and pays in GPay, PhonePe, Paytm or any bank app; the amount is already filled. At the counter, show a QR instead. |
| 📶 | **Offline-first PWA** | Installable; the ledger lives on the phone and works without internet. CSV export and JSON backup/restore. |
| 🌐 | **Trilingual UI** | English, தமிழ், हिंदी. |

## Tech stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router, `vite-plugin-pwa` (service worker, installable)
- **AI:** Google Gemini (`gemini-flash-latest`, with fallbacks) called from a serverless function using **JSON-schema constrained output**, multimodal input (image, audio, text)
- **Backend:** Vercel serverless function (`api/parse.ts`); the API key stays on the server; payload limits and per-IP rate limiting protect the free quota
- **Audio:** browser `MediaRecorder` → resampled to 16 kHz mono WAV in the browser (works on Chrome and Safari)
- **Payments:** UPI deep links (`upi://pay`) and QR codes generated on the device; no payment data passes through our server
- **Storage:** on-device (`localStorage`), with CSV export and JSON backup
- **Hosting:** Vercel

```
 Phone (PWA)                                   Vercel
 ┌──────────────────────────────┐   POST     ┌───────────────────────┐   JSON-schema   ┌────────┐
 │ Camera / Mic / Text           │ ─────────▶ │ api/parse.ts           │ ─────────────▶ │ Gemini │
 │  → compress image / WAV 16k   │            │  validate, rate-limit, │ ◀───────────── │        │
 │ Review screen (fuzzy match)   │ ◀───────── │  clean + clamp output  │                └────────┘
 │ Ledger + Chase today (local)  │  entries   └───────────────────────┘
 │ WhatsApp reminder ──▶ /pay page ──▶ upi://pay (GPay / PhonePe / Paytm)
 └──────────────────────────────┘
```

## Run it locally

Requires Node 20+ (Node 22+ to run the local API server directly from TypeScript).

```bash
npm install
cp .env.example .env            # then put your key in GEMINI_API_KEY (free: https://aistudio.google.com/apikey)

# terminal 1: local API on :3001 (use MOCK_AI=1 to try the UI without a key)
GEMINI_API_KEY=your-key npm run dev:api

# terminal 2: the app on :5173 (proxies /api to :3001)
npm run dev
```

Production build: `npm run build` (type-checks, then builds to `dist/`).

### Deploy on Vercel

Import the repo in Vercel (framework: Vite), add the `GEMINI_API_KEY` environment variable, deploy. `vercel.json` handles SPA routing and the function timeout.

## Project layout

```
api/parse.ts          AI parsing endpoint (image | audio | text → entries)
api/health.ts         tells the app whether AI is configured
src/lib/              store, ledger maths, UPI + WhatsApp helpers, audio/image processing, i18n, demo data
src/pages/            Home, Customers, Customer ledger, Scan, Voice, Settings, Pay, Onboarding
src/components/       Layout, review screen, sheets, UI primitives
public/samples/       sample khata pages for judges to try
```

## What's next

- Cloud sync and multi-device access for shops with staff
- Auto-detected payments from UPI SMS / bank notifications to close entries automatically
- Weekly WhatsApp summary for the shop owner, and scheduled reminders
- Credit limits and risk flags per customer

## License

MIT
