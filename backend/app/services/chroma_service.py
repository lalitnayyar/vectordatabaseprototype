import json
import uuid
from typing import Any

import chromadb
from chromadb.config import Settings as ChromaSettings
from chromadb.utils import embedding_functions

from app.config import settings
from app.logger import orchestrator_logger


class ChromaService:
    COLLECTION_NAME = "crm_leads"

    def __init__(self) -> None:
        self._client: chromadb.ClientAPI | None = None
        self._collection = None
        self._embedding_fn = None

    def _ensure_client(self) -> chromadb.ClientAPI:
        if self._client is None:
            orchestrator_logger.info(
                f"Initializing ChromaDB at {settings.chroma_persist_dir}"
            )
            self._client = chromadb.PersistentClient(
                path=settings.chroma_persist_dir,
                settings=ChromaSettings(anonymized_telemetry=False),
            )
        return self._client

    def _ensure_embedding_fn(self):
        if self._embedding_fn is None:
            orchestrator_logger.debug("Loading ChromaDB ONNX MiniLM embeddings")
            self._embedding_fn = embedding_functions.ONNXMiniLM_L6_V2()
        return self._embedding_fn

    def _ensure_collection(self):
        client = self._ensure_client()
        if self._collection is None:
            self._collection = client.get_or_create_collection(
                name=self.COLLECTION_NAME,
                embedding_function=self._ensure_embedding_fn(),
                metadata={"hnsw:space": "cosine"},
            )
        return self._collection

    @property
    def is_connected(self) -> bool:
        try:
            self._ensure_collection()
            return True
        except Exception as exc:
            orchestrator_logger.error(f"ChromaDB connection failed: {exc}")
            return False

    @property
    def record_count(self) -> int:
        try:
            collection = self._ensure_collection()
            return collection.count()
        except Exception:
            return 0

    def add_lead(
        self,
        name: str,
        email: str,
        company: str,
        notes: str,
        metadata: dict[str, Any] | None = None,
        record_id: str | None = None,
    ) -> str:
        collection = self._ensure_collection()
        record_id = record_id or f"LEAD-{uuid.uuid4().hex[:8].upper()}"
        document = f"Name: {name}\nEmail: {email}\nCompany: {company}\nNotes: {notes}"
        meta = {
            "record_id": record_id,
            "name": name,
            "email": email,
            "company": company,
            **(metadata or {}),
        }
        meta_str = {
            k: json.dumps(v) if isinstance(v, (dict, list)) else str(v)
            for k, v in meta.items()
        }
        collection.add(
            ids=[record_id],
            documents=[document],
            metadatas=[meta_str],
        )
        orchestrator_logger.info(f"Ingested lead {record_id} into vector store")
        return record_id

    def bulk_add(self, leads: list[dict[str, Any]]) -> int:
        if not leads:
            return 0
        collection = self._ensure_collection()
        ids, documents, metadatas = [], [], []
        for lead in leads:
            record_id = lead.get("record_id") or f"LEAD-{uuid.uuid4().hex[:8].upper()}"
            document = (
                f"Name: {lead['name']}\nEmail: {lead['email']}\n"
                f"Company: {lead['company']}\nNotes: {lead.get('notes', '')}"
            )
            meta = {
                "record_id": record_id,
                "name": lead["name"],
                "email": lead["email"],
                "company": lead["company"],
            }
            if lead.get("metadata"):
                meta.update(lead["metadata"])
            meta_str = {
                k: json.dumps(v) if isinstance(v, (dict, list)) else str(v)
                for k, v in meta.items()
            }
            ids.append(record_id)
            documents.append(document)
            metadatas.append(meta_str)

        batch_size = 100
        for i in range(0, len(ids), batch_size):
            collection.add(
                ids=ids[i : i + batch_size],
                documents=documents[i : i + batch_size],
                metadatas=metadatas[i : i + batch_size],
            )
        orchestrator_logger.info(f"Bulk ingested {len(ids)} leads")
        return len(ids)

    def _format_snippets(
        self,
        ids: list[str],
        documents: list[str],
        metadatas: list[dict],
        distances: list[float] | None = None,
    ) -> list[dict[str, Any]]:
        snippets = []
        for i, doc_id in enumerate(ids):
            metadata = metadatas[i]
            if distances is not None:
                score = round(max(0, 1 - distances[i]), 4)
            else:
                score = 1.0
            snippets.append(
                {
                    "record_id": metadata.get("record_id", doc_id),
                    "content": documents[i],
                    "metadata": metadata,
                    "score": score,
                }
            )
        return snippets

    def search(self, query: str, top_k: int = 5) -> list[dict[str, Any]]:
        collection = self._ensure_collection()
        count = collection.count()
        if count == 0:
            return []
        n = min(max(top_k, 1), count)
        results = collection.query(
            query_texts=[query],
            n_results=n,
            include=["documents", "metadatas", "distances"],
        )
        return self._format_snippets(
            results["ids"][0],
            results["documents"][0],
            results["metadatas"][0],
            results["distances"][0],
        )

    def sample_leads(self, limit: int = 5) -> list[dict[str, Any]]:
        """Return up to `limit` leads without semantic ranking (for list/browse queries)."""
        collection = self._ensure_collection()
        count = collection.count()
        if count == 0:
            return []
        n = min(max(limit, 1), count)
        results = collection.get(limit=n, include=["documents", "metadatas"])
        return self._format_snippets(
            results["ids"],
            results["documents"],
            results["metadatas"],
        )


chroma_service = ChromaService()
