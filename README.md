# LATAM Entry Snapshot — NZTE Internal BDM Tool

A Next.js app that scores 8 Latin American markets against a company profile and generates a ranked comparison, strategic narrative, risk flags, entry mode recommendation, and 90-day plan.

## Setup

### 1. Clone and install

```bash
git clone <your-repo-url>
cd latam-entry-snapshot
npm install
```

### 2. Add your API key

Create `.env.local` in the project root:

```
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

Never commit this file. It is already in `.gitignore`.

### 3. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy to Vercel

### Option A — Vercel dashboard (recommended)

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project → Import your repo
3. In **Environment Variables**, add `ANTHROPIC_API_KEY` with your key
4. Click Deploy

### Option B — Vercel CLI

```bash
npm install -g vercel
vercel
# Follow prompts, then add env var:
vercel env add ANTHROPIC_API_KEY
vercel --prod
```

## Project structure

```
app/
  layout.jsx          # Root layout + Google Fonts
  page.jsx            # Full app (client component)
  api/
    generate/
      route.js        # POST /api/generate — AI narrative via Claude
    website/
      route.js        # POST /api/website — company URL reader via Claude + web_search
lib/
  scoring.js          # Deterministic scoring engine (standalone reference)
```

## How it works

- **Scoring** is deterministic — no AI involved in the market scores
- **API key** lives only in server-side routes — never exposed to the browser
- **PDF** uses native `window.print()` with a print stylesheet — no library needed
- **Fallback** activates automatically if the AI call fails or times out

## Print / PDF

Click **Print / Save PDF** on the results page. In the browser print dialog, choose **Save as PDF**. The print stylesheet hides the navigation bars and optimises the layout for A4.
