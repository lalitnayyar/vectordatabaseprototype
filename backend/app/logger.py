import asyncio
from collections import deque
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import AsyncIterator


class LogLevel(str, Enum):
    INFO = "INFO"
    DEBUG = "DEBUG"
    ERROR = "ERROR"


@dataclass
class LogEntry:
    level: LogLevel
    message: str
    timestamp: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class OrchestratorLogger:
    def __init__(self, max_entries: int = 500):
        self._entries: deque[LogEntry] = deque(maxlen=max_entries)
        self._subscribers: list[asyncio.Queue[LogEntry]] = []

    def log(self, level: LogLevel, message: str) -> LogEntry:
        entry = LogEntry(level=level, message=message)
        self._entries.append(entry)
        for queue in list(self._subscribers):
            try:
                queue.put_nowait(entry)
            except asyncio.QueueFull:
                pass
        return entry

    def info(self, message: str) -> LogEntry:
        return self.log(LogLevel.INFO, message)

    def debug(self, message: str) -> LogEntry:
        return self.log(LogLevel.DEBUG, message)

    def error(self, message: str) -> LogEntry:
        return self.log(LogLevel.ERROR, message)

    def history(self, limit: int = 100) -> list[LogEntry]:
        return list(self._entries)[-limit:]

    async def subscribe(self) -> AsyncIterator[LogEntry]:
        queue: asyncio.Queue[LogEntry] = asyncio.Queue(maxsize=100)
        self._subscribers.append(queue)
        try:
            for entry in self.history(50):
                yield entry
            while True:
                entry = await queue.get()
                yield entry
        finally:
            if queue in self._subscribers:
                self._subscribers.remove(queue)


orchestrator_logger = OrchestratorLogger()
