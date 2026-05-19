# RAG.Engine — Run Instructions

## Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Python | 3.10+ | Backend API |
| Node.js | 18+ | Frontend dev server |
| npm | 9+ | Frontend dependencies |

Check versions:

```bash
python3 --version
node --version
npm --version
```

---

## First-time setup

### 1. Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows (cmd): .venv\Scripts\activate.bat
                                     # Windows (PowerShell): .venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Copy environment file and add your API key (optional but recommended for full chat answers):

```bash
cp .env.example .env
```

Edit `backend/.env`:

```env
OPENAI_API_KEY=sk-your-key-here
LLM_PROVIDER=openai
CHROMA_PERSIST_DIR=./chroma_data
# Prototype token savers (optional — defaults shown)
LLM_CONTEXT_MAX_LEADS=3
LLM_NOTES_MAX_CHARS=60
LLM_MAX_OUTPUT_TOKENS=200
```

Without `OPENAI_API_KEY`, the app still runs in **retrieval-only mode** (vector search + ranked leads, no LLM synthesis).

### Prototype mode: minimize LLM tokens

Retrieval and the **Retrieved Context Snippets** panel stay full-fidelity. Only the LLM prompt is minimized:

| Setting | Default | Effect |
|---------|---------|--------|
| `LLM_CONTEXT_MAX_LEADS` | `3` | Max leads sent to the LLM (top scores) |
| `LLM_NOTES_MAX_CHARS` | `60` | Truncate notes in LLM context |
| `LLM_MAX_OUTPUT_TOKENS` | `200` | Cap answer length |
| `RAG_DEFAULT_TOP_K` | `5` | How many snippets the API/UI still retrieve |

Compact LLM context format: `Record_ID|name|company|industry|stage|notes…`

To allow more context later, raise `LLM_CONTEXT_MAX_LEADS` (e.g. `5`) in `.env` and restart the backend.

### 2. Frontend

```bash
cd frontend
npm install
```

---

## Run the application

Use **two terminals** — backend first, then frontend.

### Terminal 1 — Backend (port 8000)

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

You should see:

```text
Uvicorn running on http://127.0.0.1:8000
```

Verify the API:

```bash
curl http://127.0.0.1:8000/api/health
```

Expected response (example):

```json
{"chromadb": true, "llm": true, "record_count": 0}
```

### Terminal 2 — Frontend (port 5173)

```bash
cd frontend
npm run dev
```

Open in your browser:

**http://localhost:5173**

The frontend proxies `/api` requests to the backend on port 8000.

---

## Quick usage

1. **CRM Data** — Click **Seed 1000 Leads** or submit the manual ingestion form.
2. **RAG Chat** — Ask a question (e.g. `FinTech prospects in negotiation stage`).
3. **Orchestrator** — View live logs and performance gauges.

### Example chat queries (after seeding)

- `List 5 leads in the FinTech industry`
- `Show me 5 prospects in negotiation stage`
- `Give me 5 leads`

---

## RAG chat: “only 2 leads” when you asked for 5

This is normal RAG behavior: the LLM can only use leads returned by retrieval. It cannot invent records that are not in the context.

### Check how many leads are indexed

Sidebar shows **“X records indexed”**, or run:

```bash
curl http://127.0.0.1:8000/api/health
```

If `record_count` is **2**, you only have two leads in ChromaDB.

### Fix: add more CRM data

1. Open **CRM Data**
2. Click **Seed 1000 Leads**
3. Retry your question in **RAG Chat**

### Verify what retrieval actually sent

In **RAG Chat**, expand **Retrieved Context Snippets** under the assistant reply. That panel is the exact context passed to the LLM. If it shows 2 snippets, the model was correct to say only 2 leads were available.

### How retrieval handles “N leads” requests

The backend automatically:

- Parses counts in questions (e.g. “5 leads”, “top 10”)
- Retrieves up to that many records (max 20)
- Uses broad sampling for list-style queries like “show me 5 leads”
- Tops up with additional CRM records when semantic search returns fewer than requested

Restart the backend after pulling code changes:

```bash
cd backend && source .venv/bin/activate && uvicorn app.main:app --reload --port 8000
```

---

## Stopping services

Press `Ctrl+C` in each terminal to stop the backend and frontend.

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `ChromaDB OFFLINE` in sidebar | Ensure backend is running on port 8000 |
| Frontend shows network errors | Start backend before frontend |
| `npm: command not found` | Install Node.js: `sudo apt install nodejs npm` (Linux) or use [nodejs.org](https://nodejs.org) |
| First ingest/chat is slow | ChromaDB downloads the ONNX embedding model on first use (~1–2 min) |
| `LLM OFFLINE` | Set `OPENAI_API_KEY` in `backend/.env` and restart the backend |
| Chat says “only 2 leads” / “cannot provide 5 leads” | See [RAG chat: “only 2 leads” when you asked for 5](#rag-chat-only-2-leads-when-you-asked-for-5) — usually seed the DB first |
| `Failed to send telemetry event … capture() takes 1 positional argument` | Run `pip install -r requirements.txt` (pins `posthog<6`). Harmless if startup still completes; fixed in current `requirements.txt` |
| Port 8000 already in use | Stop the other process or run: `uvicorn app.main:app --reload --port 8001` (update Vite proxy in `frontend/vite.config.ts` if you change the port) |

---

## Optional: helper script

```bash
chmod +x scripts/dev.sh
./scripts/dev.sh backend    # Terminal 1
./scripts/dev.sh frontend   # Terminal 2
```
