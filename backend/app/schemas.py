from typing import Any

from pydantic import BaseModel, Field


class LeadIngest(BaseModel):
    name: str
    email: str
    company: str
    notes: str = ""
    metadata: dict[str, Any] = Field(default_factory=dict)


class LeadResponse(BaseModel):
    record_id: str
    message: str


class ChatRequest(BaseModel):
    message: str
    top_k: int = 5  # retrieval count for UI/snippets; LLM context capped separately


class ContextSnippet(BaseModel):
    record_id: str
    content: str
    metadata: dict[str, Any]
    score: float


class ChatResponse(BaseModel):
    answer: str
    snippets: list[ContextSnippet]
    latency_ms: float
    token_usage: int


class HealthStatus(BaseModel):
    chromadb: bool
    llm: bool
    record_count: int


class AnalyticsResponse(BaseModel):
    vector_db_capacity: int
    vector_db_max: int
    token_usage: int
    retrieval_precision: float
    avg_latency_ms: float
    total_queries: int


class LogEntrySchema(BaseModel):
    level: str
    message: str
    timestamp: str
