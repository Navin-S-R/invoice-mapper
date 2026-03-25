from functools import lru_cache

import chromadb.utils.embedding_functions as ef

from backend.config import settings


@lru_cache(maxsize=1)
def get_embedding_function() -> ef.SentenceTransformerEmbeddingFunction:
	return ef.SentenceTransformerEmbeddingFunction(model_name=settings.embedding_model)
