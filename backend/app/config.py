from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    openai_api_key: str = ""
    huggingface_api_key: str = ""
    llm_provider: str = "openai"
    llm_model: str = "gpt-4o-mini"
    chroma_persist_dir: str = "./chroma_data"
    embedding_model: str = "onnx-mini-l6-v2"
    # Prototype token limits (retrieval/snippets stay full; LLM gets compact context)
    rag_default_top_k: int = 5
    llm_context_max_leads: int = 3
    llm_notes_max_chars: int = 60
    llm_max_output_tokens: int = 200

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
