from fastapi import APIRouter, HTTPException

from app.schemas import ChatRequest, ChatResponse, ContextSnippet
from app.services.chroma_service import chroma_service
from app.services.rag_service import rag_service

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("/query", response_model=ChatResponse)
def chat_query(request: ChatRequest) -> ChatResponse:
    if not chroma_service.is_connected:
        raise HTTPException(status_code=503, detail="ChromaDB unavailable")
    if not request.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    result = rag_service.query(request.message, top_k=request.top_k)
    snippets = [
        ContextSnippet(
            record_id=s["record_id"],
            content=s["content"],
            metadata=s["metadata"],
            score=s["score"],
        )
        for s in result["snippets"]
    ]
    return ChatResponse(
        answer=result["answer"],
        snippets=snippets,
        latency_ms=result["latency_ms"],
        token_usage=result["token_usage"],
    )
