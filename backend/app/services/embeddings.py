"""Embedding generation and Qdrant vector database operations."""
import logging
from typing import Any
from uuid import uuid4

from qdrant_client import QdrantClient, models
from sentence_transformers import SentenceTransformer

from app.config import settings

logger = logging.getLogger(__name__)


class EmbeddingService:
    """Singleton service for embeddings and vector search."""

    _instance: "EmbeddingService | None" = None
    _model: SentenceTransformer | None = None
    _client: QdrantClient | None = None

    def __new__(cls) -> "EmbeddingService":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __init__(self) -> None:
        if self._model is not None:
            return
        # Load multilingual embedding model (supports Arabic, French, English)
        self._model = SentenceTransformer(settings.EMBEDDING_MODEL)
        self._client = QdrantClient(url=settings.QDRANT_URL, timeout=30, check_compatibility=False)
        self._ensure_collection()

    def _ensure_collection(self) -> None:
        """Create Qdrant collection if it doesn't exist."""
        try:
            collections = self._client.get_collections().collections
            names = [c.name for c in collections]
            if settings.QDRANT_COLLECTION not in names:
                self._client.create_collection(
                    collection_name=settings.QDRANT_COLLECTION,
                    vectors_config=models.VectorParams(
                        size=self._model.get_sentence_embedding_dimension(),
                        distance=models.Distance.COSINE,
                    ),
                )
        except Exception as e:
            logger.warning(f"Could not connect to Qdrant to ensure collection: {e}")

    def embed_text(self, text: str) -> list[float]:
        """Generate embedding for a single text."""
        return self._model.encode(text, normalize_embeddings=True).tolist()

    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        """Generate embeddings for multiple texts."""
        return self._model.encode(texts, normalize_embeddings=True).tolist()

    def upsert_program(self, program_id: int, text: str, payload: dict[str, Any]) -> None:
        """Insert or update a program vector."""
        vector = self.embed_text(text)
        self._client.upsert(
            collection_name=settings.QDRANT_COLLECTION,
            points=[
                models.PointStruct(
                    id=str(uuid4()),
                    vector=vector,
                    payload={"program_id": program_id, **payload},
                )
            ],
        )

    def upsert_programs_batch(self, items: list[dict[str, Any]]) -> None:
        """Batch upsert programs with their embeddings."""
        texts = [item["text"] for item in items]
        vectors = self.embed_texts(texts)
        points = []
        for item, vector in zip(items, vectors, strict=False):
            points.append(
                models.PointStruct(
                    id=str(uuid4()),
                    vector=vector,
                    payload={"program_id": item["program_id"], **item["payload"]},
                )
            )
        if points:
            self._client.upsert(
                collection_name=settings.QDRANT_COLLECTION,
                points=points,
            )

    def search(
        self, query: str, limit: int = 10, score_threshold: float = 0.3
    ) -> list[dict[str, Any]]:
        """Semantic search for programs similar to query."""
        vector = self.embed_text(query)
        # Use direct HTTP API since client version (1.20) doesn't match server (1.9)
        import httpx
        url = f"{settings.QDRANT_URL}/collections/{settings.QDRANT_COLLECTION}/points/search"
        payload = {
            "vector": vector,
            "limit": limit,
            "score_threshold": score_threshold,
            "with_payload": True,
        }
        try:
            resp = httpx.post(url, json=payload, timeout=30)
            resp.raise_for_status()
            data = resp.json()
            return [
                {
                    "program_id": hit.get("payload", {}).get("program_id"),
                    "score": hit.get("score", 0),
                    "payload": hit.get("payload", {}),
                }
                for hit in data.get("result", [])
            ]
        except Exception as e:
            logger.error(f"Vector search failed: {e}")
            return []

    def delete_program(self, program_id: int) -> None:
        """Delete all vectors for a program."""
        self._client.delete(
            collection_name=settings.QDRANT_COLLECTION,
            points_selector=models.FilterSelector(
                filter=models.Filter(
                    must=[
                        models.FieldCondition(
                            key="program_id",
                            match=models.MatchValue(value=program_id),
                        )
                    ]
                )
            ),
        )

    def reindex_all(self, db) -> None:
        """Rebuild the entire vector index from database."""
        from app.models.program import Program

        programs = db.query(Program).filter(Program.is_active == True).all()
        items = []
        for p in programs:
            # Build rich text for embedding
            text_parts = [
                p.name,
                p.domain,
                p.level,
                p.degree,
                p.description or "",
                p.career_prospects or "",
                p.skills_interest or "",
                p.admission_criteria or "",
            ]
            if p.keywords:
                text_parts.extend(p.keywords)
            text = " | ".join(text_parts)

            items.append(
                {
                    "program_id": p.id,
                    "text": text,
                    "payload": {
                        "name": p.name,
                        "domain": p.domain,
                        "level": p.level,
                        "degree": p.degree,
                        "duration_years": p.duration_years,
                        "language": p.language,
                        "admission_type": p.admission_type,
                        "institution_id": p.institution_id,
                        "city": p.institution.city if p.institution else "",
                        "country": p.institution.country if p.institution else "",
                    },
                }
            )
        self.upsert_programs_batch(items)


# Singleton instance
embedding_service = EmbeddingService()