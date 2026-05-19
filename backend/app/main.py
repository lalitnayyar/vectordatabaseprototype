import os

# Must be set before chromadb is imported (posthog telemetry compat)
os.environ.setdefault("ANONYMIZED_TELEMETRY", "False")

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.logger import orchestrator_logger
from app.routers import analytics, chat, ingest
from app.services.chroma_service import chroma_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    orchestrator_logger.info("RAG.Engine Orchestrator starting...")
    chroma_service.is_connected
    orchestrator_logger.info(
        f"ChromaDB ready — {chroma_service.record_count} records indexed"
    )
    yield
    orchestrator_logger.info("RAG.Engine Orchestrator shutting down")


app = FastAPI(
    title="RAG.Engine Orchestrator",
    description="LLM engineer platform for CRM-backed RAG workflows",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ingest.router)
app.include_router(chat.router)
app.include_router(analytics.router)


@app.get("/")
def root():
    return {"service": "RAG.Engine Orchestrator", "status": "running"}
