# Vox

Voicemail in, prioritized ticket out. Vox turns a small business's unheard voicemails into structured, urgency-ranked CRM tickets — transcribed, classified, logged, and confirmed back to the caller with a generated voice callback.

## How it works

```
Browser (record/upload audio)
        │
        ▼
Next.js frontend ──POST audio──▶ FastAPI backend
        │                            ├─▶ faster-whisper: audio → transcript
        │                            ├─▶ Gemini: transcript → intent, urgency, entities
        │                            ├─▶ Supabase: ticket row (tenant-scoped, RLS)
        │                            ├─▶ ElevenLabs: callback confirmation audio
        │                            └─▶ Supabase Storage: audio files
        ▼
Dashboard (authenticated) — row-level security guarantees each business
owner only ever sees their own tickets.
```

## Repo layout

| Path | What it is |
|---|---|
| `web/` | Next.js (App Router) — marketing site, public `/demo`, authenticated dashboard |
| `api/` | FastAPI — the voicemail processing pipeline |
| `supabase/` | SQL migrations: schema + row-level security policies |

## Stack

Everything runs on free tiers — no paid service anywhere.

- **Frontend:** Next.js + TypeScript + Tailwind CSS (Vercel)
- **Backend:** FastAPI, Python (Render / Fly.io)
- **Database / Auth / Storage:** Supabase (Postgres with RLS)
- **Transcription:** faster-whisper, self-hosted
- **Classification:** Gemini (`gemini-2.5-flash`), structured JSON output
- **Voice callback:** ElevenLabs

## Local development

### Frontend

```bash
cd web
cp .env.example .env.local   # fill in Supabase project values
npm install
npm run dev
```

### Backend

```bash
cd api
cp .env.example .env         # fill in Gemini / ElevenLabs / Supabase keys
python -m venv .venv
.venv/Scripts/activate       # Windows; use source .venv/bin/activate elsewhere
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Database

Create a Supabase project, then run the SQL in `supabase/migrations/` (in order) from the Supabase SQL editor. Create two public storage buckets: `voicemails` and `callbacks`.

Missing API keys degrade gracefully: the pipeline falls back to clearly-labeled stub responses so the app stays runnable end to end without any accounts.
