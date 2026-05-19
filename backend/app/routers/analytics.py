import asyncio
import json

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from app.logger import orchestrator_logger
from app.metrics import metrics
from app.schemas import AnalyticsResponse, HealthStatus, LogEntrySchema
from app.services.chroma_service import chroma_service
from app.services.rag_service import rag_service

router = APIRouter(tags=["analytics"])


@router.get("/api/health", response_model=HealthStatus)
def health() -> HealthStatus:
    return HealthStatus(
        chromadb=chroma_service.is_connected,
        llm=rag_service.llm_connected,
        record_count=chroma_service.record_count,
    )


@router.get("/api/analytics", response_model=AnalyticsResponse)
def analytics() -> AnalyticsResponse:
    count = chroma_service.record_count
    return AnalyticsResponse(
        vector_db_capacity=count,
        vector_db_max=5000,
        token_usage=metrics.token_usage,
        retrieval_precision=metrics.retrieval_precision,
        avg_latency_ms=metrics.avg_latency_ms,
        total_queries=metrics.retrieval_queries,
    )


@router.get("/api/logs", response_model=list[LogEntrySchema])
def get_logs(limit: int = 100) -> list[LogEntrySchema]:
    return [
        LogEntrySchema(level=e.level.value, message=e.message, timestamp=e.timestamp)
        for e in orchestrator_logger.history(limit)
    ]


@router.get("/api/logs/stream")
async def stream_logs():
    async def event_generator():
        async for entry in orchestrator_logger.subscribe():
            data = json.dumps(
                {
                    "level": entry.level.value,
                    "message": entry.message,
                    "timestamp": entry.timestamp,
                }
            )
            yield f"data: {data}\n\n"
            await asyncio.sleep(0)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        },
    )
