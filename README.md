# ⚡ AdSync AI — Landing Page Personalization Engine

> **AI-native tool that matches your landing page to your ad creative — automatically.**  
> Built for the Troopod Assignment · Powered by Google Gemini 2.0 Flash

---

## 🎯 What It Does

AdSync AI takes two inputs:
1. **An ad creative** (image URL or file upload)
2. **A landing page URL**

And produces a **fully personalized, CRO-optimized version** of that landing page — aligned to the ad's message, tone, offer, and audience — in under 30 seconds.

This is not a page builder. It enhances the **existing page** using CRO principles and message-match personalization.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🤖 AI Vision Analysis | Gemini 2.0 Flash reads and understands your ad creative |
| 🌐 Live Page Scraping | Fetches real-time content from any landing page URL |
| 📊 CRO Score | Before/after conversion score with improvement breakdown |
| 👁 Live Preview | Sandboxed iframe preview of the personalized page |
| 🔄 Change Diff | Side-by-side view of every change with AI reasoning |
| 📈 Deep Insights | Full ad + page analysis with messaging gap detection |
| ⟨/⟩ HTML Export | Copy or download the personalized HTML instantly |
| 🕐 Session History | Re-load any past analysis without re-running AI |
| 📤 Upload Support | Drag & drop ad image upload (PNG, JPG, WebP) |
| ⚡ Try Demo | One-click demo mode with no inputs required |

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- A free [Google Gemini API key](https://aistudio.google.com/app/apikey)

### Installation

```bash
# Clone the repo
git clone https://github.com/yourusername/adsync.git
cd adsync

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Add your Gemini API key to .env.local
```

### Environment Variables

Create a `.env.local` file in the root:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 How to Test

### Option 1 — Try Demo (No inputs needed)
Click the **"Try Demo"** button on the homepage for an instant test.

### Option 2 — Manual Test

| Field | Example Value |
|---|---|
| Ad Image URL | `https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800` |
| Landing Page URL | `https://notion.so` |

### Option 3 — Upload Your Own Ad
Switch to the **Upload** tab and drag & drop any PNG/JPG ad creative.

---

## 🗺 System Flow

```
User Input (Ad + URL)
        │
        ▼
┌─────────────────────┐
│   /api/scrape       │  ← Fetches live HTML, extracts headings,
│   Scrape Agent      │    CTAs, colors, text, meta description
└─────────────────────┘
        │
        ▼
┌─────────────────────┐
│   /api/analyze      │  ← Sends ad image (base64) + page data
│   AI Vision Agent   │    to Gemini 2.0 Flash multimodal API
└─────────────────────┘
        │
        ▼
┌─────────────────────┐
│  Structured JSON    │  ← adAnalysis, pageAnalysis,
│  Response Parser    │    personalizations, croScore, HTML
└─────────────────────┘
        │
        ▼
   UI Renders:
   • Live Preview  • Change Diff
   • CRO Score     • Insights
   • HTML Export   • History
```

---

## 🏗 Project Structure

```
adsync/
├── app/
│   ├── api/
│   │   ├── analyze/
│   │   │   └── route.ts      # AI Vision + CRO Agent (Gemini)
│   │   └── scrape/
│   │       └── route.ts      # Landing page scraper
│   ├── globals.css            # Global styles
│   ├── layout.tsx             # Root layout
│   └── page.tsx               # Main UI (all frontend logic)
├── .env.local                 # API keys (not committed)
└── README.md
```

---

## 🛡 Reliability & Safety

### Handling Random Page Changes
- Every run re-scrapes the URL live — no cached page state
- Regex-based extraction works on any HTML structure
- AI adapts automatically to whatever content it receives

### Handling Broken UI
- Non-200 HTTP responses return clean error messages
- Generated HTML is sandboxed in an iframe — can't crash the host app
- All result fields use optional chaining throughout the UI

### Handling Hallucinations
- Prompt mandates **raw JSON only** — no narrative text
- Strict output schema defined in the prompt
- Fallback JSON parser if primary parse fails
- Side-by-side diff lets users verify every AI change

### Handling Inconsistent Outputs
- Structured prompt with fixed role + schema = low variance
- Session history lets users compare multiple runs
- One-click re-run without re-scraping
- Output validation checks for all required fields

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) + TypeScript |
| Styling | Inline CSS (zero framework dependency) |
| AI Model | Google Gemini 2.0 Flash (multimodal) |
| File Upload | react-dropzone |
| Scraping | Native fetch + regex (serverless-compatible) |
| Deployment | Vercel |
| API Security | Server-side env vars (keys never exposed) |

---

## 🚢 Deployment

### Deploy to Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Add environment variable in Vercel dashboard:
# GEMINI_API_KEY = your_key_here
```

Or connect your GitHub repo to [vercel.com](https://vercel.com) for automatic deployments.

---

## 📋 API Reference

### `POST /api/scrape`

Scrapes a landing page and returns structured data.

**Request:**
```json
{ "url": "https://example.com" }
```

**Response:**
```json
{
  "success": true,
  "title": "Page Title",
  "metaDescription": "...",
  "headings": ["H1 text", "H2 text"],
  "ctas": ["Get Started", "Try Free"],
  "colors": ["#6366f1", "#ffffff"],
  "textContent": "...",
  "rawHtml": "..."
}
```

---

### `POST /api/analyze`

Analyzes ad + page data and returns personalization.

**Request:**
```json
{
  "adImageUrl": "https://example.com/ad.jpg",
  "pageData": { ... },
  "landingPageUrl": "https://example.com"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "adAnalysis": { "mainMessage": "...", "targetAudience": "...", ... },
    "pageAnalysis": { "currentHeadline": "...", "gaps": [...], ... },
    "personalizations": [{ "element": "Hero Headline", "original": "...", "personalized": "...", "reason": "..." }],
    "croScore": { "before": 42, "after": 78, "improvements": [...] },
    "personalizedHtml": "<html>...</html>"
  }
}
```

---

## 🔮 Roadmap (Production Scale)

- [ ] Persistent history with Supabase/Postgres
- [ ] User authentication with NextAuth
- [ ] Webhook integration with Webflow, WordPress, Shopify
- [ ] UTM parameter-based automatic personalization
- [ ] A/B test variant scheduling
- [ ] Multi-language personalization support
- [ ] Batch processing for multiple ad/page pairs

---

## 📄 License

Built for the Troopod Assignment. All rights reserved.

---

<div align="center">
  <strong>AdSync AI</strong> · Built with ❤️ for Troopod · Powered by Gemini 2.0 Flash
</div>
