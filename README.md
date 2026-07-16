# Vox

**Voicemail in, prioritized ticket out**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ECF8E?style=flat-square&logo=supabase)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

<!-- TODO: Add demo screenshot or GIF here -->
<!-- ![Vox Demo](./web/public/demo.gif) -->

## About

Vox turns a small business's unheard voicemails into structured, urgency-ranked CRM tickets. A caller leaves a voicemail like they always have — Vox transcribes it, classifies intent and urgency, logs it as a ticket, and calls the caller back with a generated voice confirmation, all before the business owner has even seen their phone.

## Features

- **Automatic Transcription** — Speech becomes text in seconds via self-hosted faster-whisper
- **Intent & Urgency Classification** — Gemini ranks every voicemail 1–5 so the thing that can't wait is already at the top of the queue
- **Voice Callback Confirmation** — ElevenLabs generates a spoken confirmation so callers know they were heard
- **Live Browser Demo** — Record or upload a voicemail and watch it become a ticket in real time, no account needed
- **Multi-Tenant Dashboard** — Authenticated ticket queue with Postgres row-level security guaranteeing each business only ever sees its own tickets
- **Live Phone Line** — Optional Twilio integration routes real incoming calls through the same pipeline

## Tech Stack

| Category | Technologies |
|----------|-------------|
| Frontend | Next.js 16 (App Router), React, TypeScript, Tailwind CSS |
| Backend | FastAPI, Python |
| Database / Auth / Storage | Supabase (Postgres with row-level security) |
| Transcription | faster-whisper, self-hosted |
| Classification | Google Gemini (`gemini-2.5-flash`), structured JSON output |
| Voice callback | ElevenLabs |
| Telephony (optional) | Twilio |
| Deployment | Vercel (frontend), Render / Fly.io (backend) |

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.11+
- Supabase project (Postgres, Auth, Storage)
- Google Gemini API key
- ElevenLabs API key

### Installation

1. Clone the repository:
```bash
git clone https://github.com/armanS19/Vox.git
cd Vox
```

2. Set up the frontend:
```bash
cd web
cp .env.example .env.local   # fill in Supabase project values
npm install
npm run dev
```

3. Set up the backend:
```bash
cd api
cp .env.example .env         # fill in Gemini / ElevenLabs / Supabase keys
python -m venv .venv
.venv/Scripts/activate       # Windows; use source .venv/bin/activate elsewhere
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

4. Set up the database — create a Supabase project, then run the SQL in `supabase/migrations/` (in order) from the Supabase SQL editor. Create two public storage buckets: `voicemails` and `callbacks`.

5. Open [http://localhost:3000](http://localhost:3000) in your browser

Missing API keys degrade gracefully — the pipeline falls back to clearly-labeled stub responses so the app stays runnable end to end without any accounts.

## Environment Variables

### `web/.env.local`

```env
# Supabase (Project Settings -> API)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# Where the FastAPI pipeline lives
NEXT_PUBLIC_API_URL=http://localhost:8000

# The live Twilio line, shown on the landing page and /demo when set
NEXT_PUBLIC_VOX_PHONE_NUMBER=
```

### `api/.env`

```env
# Supabase (Project Settings -> API)
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=

# Gemini (aistudio.google.com -> Get API key)
GEMINI_API_KEY=

# ElevenLabs (elevenlabs.io -> Profile -> API key)
ELEVENLABS_API_KEY=
ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM

# Twilio (console.twilio.com -> Account Info) — optional, needed only
# for the live phone line; leave blank and the browser demo still works
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=
PUBLIC_BASE_URL=

# Which business receives phone tickets; unset = the oldest business
VOX_PHONE_BUSINESS_ID=

# faster-whisper model size: tiny | base | small (bigger = slower on CPU)
WHISPER_MODEL=base

# Comma-separated origins allowed to call this API
CORS_ORIGINS=http://localhost:3000,http://localhost:3001
```

## Verifying Tenant Isolation

After running the migrations, prove row-level security blocks cross-tenant reads:

```bash
cd api
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... SUPABASE_ANON_KEY=... \
  python scripts/verify_rls.py
```

It creates two throwaway tenants, confirms each can only read their own tickets (and that anonymous clients read nothing), then cleans up.

## Deployment

- **Frontend → Vercel** — import the repo, set the root directory to `web`, add the `NEXT_PUBLIC_*` env vars from `web/.env.example`.
- **Backend → Render** — the repo root has a `render.yaml` blueprint; create a Blueprint service from the repo and fill in the secret env vars. The free tier runs the `tiny` Whisper model, so expect slower cold starts while the model downloads on first request.
- **Backend → Fly.io** (alternative) — `api/Dockerfile` is ready for `fly launch`.
- Set `CORS_ORIGINS` on the API to your Vercel URL, and `NEXT_PUBLIC_API_URL` on Vercel to your API URL.

## Project Structure

```
Vox/
├── web/         # Next.js (App Router) — marketing site, public /demo, authenticated dashboard
├── api/         # FastAPI — the voicemail processing pipeline
└── supabase/    # SQL migrations: schema + row-level security policies
```

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
