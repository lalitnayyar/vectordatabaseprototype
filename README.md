# RAG.Engine Orchestrator

[![GitHub](https://img.shields.io/badge/GitHub-vectordatabaseprototype-blue)](https://github.com/lalitnayyar/vectordatabaseprototype)

A technical IDE-inspired platform for LLM engineers to manage Retrieval-Augmented Generation workflows. Bridges a local CRM vector store (ChromaDB) with LangChain orchestration and optional OpenAI/HuggingFace LLM providers.

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, Tailwind CSS, Lucide Icons |
| Backend | FastAPI, LangChain |
| Vector DB | ChromaDB (local persistent) |
| Embeddings | ChromaDB ONNX MiniLM-L6-v2 |
| LLM | OpenAI (optional), retrieval-only fallback |

## Screenshots

### Frontend — CRM Data Ingestion

Manual lead form, JSON metadata, bulk **Seed 1000 Leads**, and ChromaDB/LLM status badges.

![CRM Data module](docs/screenshots/01-crm-data.png)

### Frontend — RAG Chat (with retrieval context)

Query the vector CRM; expand **Retrieved Context Snippets** to verify `Record_ID`, scores, and metadata.

![RAG Chat](docs/screenshots/02-rag-chat.png)

![RAG Chat query result](docs/screenshots/02-rag-chat-query.png)

### Frontend — Orchestrator Logs & Analytics

Live gauges (vector DB capacity, tokens, retrieval precision) and SSE log stream.

![Orchestrator](docs/screenshots/03-orchestrator.png)

### Backend — FastAPI Swagger UI (browser)

Interactive API docs at `http://127.0.0.1:8000/docs`.

![Backend Swagger](docs/screenshots/04-backend-swagger.png)

### Backend — Health endpoint (browser)

`GET /api/health` — ChromaDB connectivity, LLM status, indexed record count.

![Backend health JSON](docs/screenshots/05-backend-health.png)

## Modules

1. **CRM Data** — Manual lead ingestion with JSON metadata, bulk "Seed 1000 Leads"
2. **RAG Chat** — Query interface with retrieved context snippets (`Record_ID`, metadata, scores)
3. **Orchestrator** — Performance gauges + live SSE log stream (`[INFO]`, `[DEBUG]`, `[ERROR]`)

## Quick Start

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # optional: set OPENAI_API_KEY
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

> **Full run instructions:** see [instructions.md](instructions.md)

## Usage Flow

1. **Seed data** — CRM Data → "Seed 1000 Leads" (or ingest manually)
2. **Query** — RAG Chat → ask e.g. "FinTech prospects in negotiation"
3. **Debug** — Orchestrator tab for live logs and retrieval metrics

## RAG chat notes

The LLM answers **only from retrieved CRM context** — it never invents leads.

| Symptom | Cause | Fix |
|---------|-------|-----|
| “The provided context only includes 2 leads… cannot provide 5” | ChromaDB has fewer records than requested, or retrieval returned fewer snippets | **Seed 1000 Leads** on CRM Data; confirm `record_count` via `/api/health` or the sidebar |
| Fewer snippets than expected in the UI panel | Same as above — check **Retrieved Context Snippets** under the reply | Seed data, then retry; use specific queries after seeding (see below) |

**Example queries (work best after seeding):**

- `List 5 leads in the FinTech industry`
- `Show me 5 prospects in negotiation stage`
- `Give me 5 leads`

**Retrieval behavior:** requests like “5 leads” automatically increase `top_k`, use broad sampling for list-style questions, and top up from the CRM when semantic search returns too few matches (max 20 per query).

## Environment

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | Enables full LLM synthesis |
| `LLM_PROVIDER` | `openai` or `huggingface` |
| `LLM_MODEL` | OpenAI model (default `gpt-4o-mini`) |
| `CHROMA_PERSIST_DIR` | ChromaDB storage path (default `./chroma_data`) |
| `LLM_CONTEXT_MAX_LEADS` | Max leads in LLM prompt (default `3`) |
| `LLM_NOTES_MAX_CHARS` | Truncate notes in LLM context (default `60`) |
| `LLM_MAX_OUTPUT_TOKENS` | Cap LLM reply length (default `200`) |
| `RAG_DEFAULT_TOP_K` | Snippets retrieved for UI (default `5`) |

Without an API key, the system runs in **retrieval-only mode** — vector search still works and returns ranked leads with context snippets.

### Prototype token savings

The UI still shows up to `RAG_DEFAULT_TOP_K` full snippets for verification. The LLM receives only the top `LLM_CONTEXT_MAX_LEADS` leads in a compact one-line-per-lead format, with a short system prompt and capped output tokens — typically **~80–90% fewer input tokens** than sending full lead documents.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| ChromaDB telemetry errors on startup (`capture() takes 1 positional argument`) | Reinstall backend deps: `pip install -r requirements.txt` (pins compatible `posthog<6`) |
| Chat cannot return N leads | Seed CRM data first; see [RAG chat notes](#rag-chat-notes) and [instructions.md](instructions.md) |
| First request slow | ONNX embedding model downloads on first ingest/query (~1–2 min) |

## Regenerate screenshots

With backend and frontend running:

```bash
npm install playwright@1.49.1 --no-save   # from repo root, once
FRONTEND_URL=http://127.0.0.1:5173 node scripts/capture-screenshots.mjs
```

## API

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | ChromaDB + LLM status |
| `/api/ingest/lead` | POST | Manual lead ingestion |
| `/api/ingest/seed?count=1000` | POST | Bulk seed |
| `/api/chat/query` | POST | RAG query |
| `/api/analytics` | GET | Dashboard metrics |
| `/api/logs/stream` | GET | SSE log stream |

## Repository

**https://github.com/lalitnayyar/vectordatabaseprototype**

## Author & disclaimer

**Author:** Lalit Nayyar  
**Contact:** [lalitnayyar@gmail.com](mailto:lalitnayyar@gmail.com)  
**Mentor:** Eddonner

This project is for **educational and demonstration purposes only**—to learn RAG, vector search, and LLM orchestration. It is a **prototype**, not production software, and is provided **as-is** without warranty of any kind.

- Do not deploy to production without your own security review, compliance checks, and hardening.
- You are responsible for API keys, data you ingest, and any costs from third-party services (e.g. OpenAI).
- Sample seed data is synthetic (Faker-generated) and must not be treated as real customer information.

*Built with mentorship from Eddonner.*
