import re
import time
from typing import Any

from app.config import settings
from app.logger import orchestrator_logger
from app.metrics import metrics
from app.services.chroma_service import chroma_service

_LEAD_COUNT_PATTERNS = [
    re.compile(
        r"\b(?:list|show|give|get|find|return|top)\s+(?:me\s+)?(\d+)\s+leads?\b", re.I
    ),
    re.compile(r"\b(\d+)\s+(?:crm\s+)?leads?\b", re.I),
    re.compile(r"\btop\s+(\d+)\b", re.I),
]

_BROAD_LIST_HINTS = re.compile(
    r"\b(list|show|give|get|sample|random|any|all)\b.*\bleads?\b|\bleads?\b.*\b(list|show)\b",
    re.I,
)

_SYSTEM_PROMPT = (
    "CRM RAG assistant. Answer only from context. Cite Record_ID. Be brief (bullets ok)."
)


def _parse_requested_lead_count(message: str) -> int | None:
    for pattern in _LEAD_COUNT_PATTERNS:
        match = pattern.search(message)
        if match:
            return min(int(match.group(1)), 20)
    return None


def _is_broad_list_query(message: str) -> bool:
    if not _parse_requested_lead_count(message):
        return False
    return bool(_BROAD_LIST_HINTS.search(message))


def _truncate(text: str, max_chars: int) -> str:
    text = " ".join(text.split())
    if len(text) <= max_chars:
        return text
    return text[: max_chars - 1] + "…"


def _notes_from_content(content: str) -> str:
    for line in content.splitlines():
        if line.startswith("Notes:"):
            return line[6:].strip()
    return ""


class RAGService:
    def __init__(self) -> None:
        self._llm_available = False
        self._check_llm()

    def _check_llm(self) -> None:
        if settings.llm_provider == "openai" and settings.openai_api_key:
            self._llm_available = True
            orchestrator_logger.info("OpenAI LLM provider configured")
        elif settings.llm_provider == "huggingface" and settings.huggingface_api_key:
            self._llm_available = True
            orchestrator_logger.info("HuggingFace LLM provider configured")
        else:
            self._llm_available = False
            orchestrator_logger.debug(
                "No LLM API key configured — retrieval-only mode active"
            )

    @property
    def llm_connected(self) -> bool:
        return self._llm_available

    def _leads_for_llm(
        self, snippets: list[dict[str, Any]], requested: int | None
    ) -> list[dict[str, Any]]:
        """Top-scored leads only; capped for prototype token budget."""
        limit = settings.llm_context_max_leads
        if requested:
            limit = min(requested, settings.llm_context_max_leads, len(snippets))
        sorted_snippets = sorted(snippets, key=lambda s: s["score"], reverse=True)
        return sorted_snippets[:limit]

    def _build_compact_context(self, snippets: list[dict[str, Any]]) -> str:
        """Minimal one-line-per-lead context for the LLM."""
        lines = []
        max_notes = settings.llm_notes_max_chars
        for s in snippets:
            meta = s.get("metadata", {})
            notes = _notes_from_content(s.get("content", "")) or meta.get("notes", "")
            notes = _truncate(str(notes), max_notes)
            lines.append(
                f"{s['record_id']}|{meta.get('name', '?')}|{meta.get('company', '?')}"
                f"|{meta.get('industry', '?')}|{meta.get('stage', '?')}|{notes}"
            )
        return "\n".join(lines)

    def _estimate_tokens(self, *parts: str) -> int:
        return sum(len(p.split()) for p in parts if p)

    def _generate_with_openai(
        self, query: str, context: str, snippet_count: int, total_indexed: int
    ) -> tuple[str, int]:
        from langchain_core.messages import HumanMessage, SystemMessage
        from langchain_openai import ChatOpenAI

        llm = ChatOpenAI(
            model=settings.llm_model,
            api_key=settings.openai_api_key,
            temperature=0.1,
            max_tokens=settings.llm_max_output_tokens,
        )
        user = f"ctx({snippet_count}/{total_indexed}):\n{context}\nq:{query}"
        response = llm.invoke(
            [SystemMessage(content=_SYSTEM_PROMPT), HumanMessage(content=user)]
        )
        usage = getattr(response, "usage_metadata", None)
        if usage and usage.get("total_tokens"):
            tokens = int(usage["total_tokens"])
        else:
            tokens = self._estimate_tokens(_SYSTEM_PROMPT, user, response.content)
        return response.content, tokens

    def _generate_fallback(
        self, query: str, snippets: list[dict[str, Any]]
    ) -> tuple[str, int]:
        if not snippets:
            return (
                "No matching CRM records. Seed leads on CRM Data first.",
                0,
            )
        lines = [f'"{query}" → {len(snippets)} hit(s):']
        for s in snippets[: settings.llm_context_max_leads]:
            meta = s.get("metadata", {})
            lines.append(
                f"• {s['record_id']} {meta.get('name', '?')} @ "
                f"{meta.get('company', '?')} ({s['score']:.0%})"
            )
        if len(snippets) > settings.llm_context_max_leads:
            lines.append(
                f"…+{len(snippets) - settings.llm_context_max_leads} more in snippets panel"
            )
        return "\n".join(lines), self._estimate_tokens("\n".join(lines))

    def _resolve_top_k(self, message: str, top_k: int) -> int:
        requested = _parse_requested_lead_count(message)
        base = top_k or settings.rag_default_top_k
        if requested:
            return max(base, requested)
        return base

    def _retrieve(self, message: str, top_k: int) -> list[dict[str, Any]]:
        resolved_k = self._resolve_top_k(message, top_k)
        total = chroma_service.record_count

        if _is_broad_list_query(message):
            orchestrator_logger.debug(f"Broad list query — sampling {resolved_k} leads")
            return chroma_service.sample_leads(resolved_k)

        snippets = chroma_service.search(message, top_k=resolved_k)
        if len(snippets) < resolved_k and total > len(snippets):
            seen = {s["record_id"] for s in snippets}
            for extra in chroma_service.sample_leads(resolved_k):
                if extra["record_id"] not in seen:
                    snippets.append(extra)
                    seen.add(extra["record_id"])
                if len(snippets) >= resolved_k:
                    break
        return snippets[:resolved_k]

    def query(self, message: str, top_k: int | None = None) -> dict[str, Any]:
        top_k = top_k or settings.rag_default_top_k
        start = time.perf_counter()
        orchestrator_logger.debug(f'Vector search: "{message[:80]}..."')

        snippets = self._retrieve(message, top_k)
        latency_ms = (time.perf_counter() - start) * 1000

        metrics.record_retrieval(len(snippets), latency_ms)
        orchestrator_logger.info(
            f"Retrieved {len(snippets)} chunks in {latency_ms:.1f}ms"
        )

        requested = _parse_requested_lead_count(message)
        llm_snippets = self._leads_for_llm(snippets, requested)
        total_indexed = chroma_service.record_count
        compact_context = self._build_compact_context(llm_snippets)

        gen_start = time.perf_counter()
        if self._llm_available and settings.llm_provider == "openai":
            try:
                answer, tokens = self._generate_with_openai(
                    message,
                    compact_context,
                    len(llm_snippets),
                    total_indexed,
                )
                orchestrator_logger.debug(
                    f"LLM synthesis ({len(llm_snippets)} leads in ctx, "
                    f"~{len(compact_context)} chars) "
                    f"in {(time.perf_counter() - gen_start) * 1000:.1f}ms"
                )
            except Exception as exc:
                orchestrator_logger.error(f"LLM generation failed: {exc}")
                answer, tokens = self._generate_fallback(message, snippets)
        else:
            answer, tokens = self._generate_fallback(message, snippets)

        metrics.record_tokens(tokens)

        return {
            "answer": answer,
            "snippets": snippets,
            "latency_ms": round(latency_ms, 1),
            "token_usage": tokens,
        }


rag_service = RAGService()
