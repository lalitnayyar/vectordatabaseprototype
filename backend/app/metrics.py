from dataclasses import dataclass, field


@dataclass
class SystemMetrics:
    token_usage: int = 0
    retrieval_queries: int = 0
    retrieval_hits: int = 0
    total_latency_ms: float = 0.0

    def record_retrieval(self, hits: int, latency_ms: float) -> None:
        self.retrieval_queries += 1
        self.retrieval_hits += hits
        self.total_latency_ms += latency_ms

    def record_tokens(self, count: int) -> None:
        self.token_usage += count

    @property
    def retrieval_precision(self) -> float:
        if self.retrieval_queries == 0:
            return 0.0
        return round((self.retrieval_hits / max(self.retrieval_queries * 5, 1)) * 100, 1)

    @property
    def avg_latency_ms(self) -> float:
        if self.retrieval_queries == 0:
            return 0.0
        return round(self.total_latency_ms / self.retrieval_queries, 1)


metrics = SystemMetrics()
