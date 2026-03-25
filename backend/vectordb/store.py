from functools import lru_cache

import chromadb

from backend.config import settings
from backend.vectordb.embeddings import get_embedding_function


@lru_cache(maxsize=1)
def get_chroma_client() -> chromadb.ClientAPI:
	settings.chroma_dir.mkdir(parents=True, exist_ok=True)
	return chromadb.PersistentClient(path=str(settings.chroma_dir))


def _collection_name(site_id: str, doctype: str) -> str:
	# ChromaDB collection names: 3-63 chars, alphanumeric + underscores/hyphens
	return f"{site_id}_{doctype}"


def get_collection(site_id: str, doctype: str) -> chromadb.Collection:
	client = get_chroma_client()
	return client.get_or_create_collection(
		name=_collection_name(site_id, doctype),
		embedding_function=get_embedding_function(),
		metadata={"hnsw:space": "cosine"},
	)


def rebuild_collection(site_id: str, doctype: str, records: list[dict]) -> int:
	"""Delete and rebuild a collection with new records."""
	client = get_chroma_client()
	col_name = _collection_name(site_id, doctype)

	# Delete existing collection if it exists
	try:
		client.delete_collection(col_name)
	except ValueError:
		pass

	collection = client.create_collection(
		name=col_name,
		embedding_function=get_embedding_function(),
		metadata={"hnsw:space": "cosine"},
	)

	if not records:
		return 0

	documents = []
	ids = []
	metadatas = []

	for record in records:
		name = record.get("name", "")
		if not name:
			continue
		doc_text = _build_document_text(doctype, record)
		documents.append(doc_text)
		ids.append(name)
		metadatas.append({"name": name, "type": doctype})

	if documents:
		collection.add(documents=documents, ids=ids, metadatas=metadatas)

	return len(documents)


def query_collection(site_id: str, doctype: str, query_text: str, top_k: int = 5) -> list[dict]:
	"""Query a collection and return results with similarity scores."""
	collection = get_collection(site_id, doctype)

	if collection.count() == 0:
		return []

	results = collection.query(query_texts=[query_text], n_results=min(top_k, collection.count()))

	suggestions = []
	if results["ids"] and results["ids"][0]:
		for i, doc_id in enumerate(results["ids"][0]):
			distance = results["distances"][0][i] if results["distances"] else 1.0
			# ChromaDB cosine distance: 0 = identical, 2 = opposite. Convert to similarity.
			similarity = 1.0 - (distance / 2.0)
			metadata = results["metadatas"][0][i] if results["metadatas"] else {}
			suggestions.append({
				"name": doc_id,
				"score": round(similarity, 4),
				"source": "vector",
				"display_text": results["documents"][0][i] if results["documents"] else doc_id,
				"metadata": metadata,
			})

	return suggestions


def delete_site_collections(site_id: str) -> None:
	"""Delete all collections for a site."""
	client = get_chroma_client()
	doctypes = ["suppliers", "items", "accounts", "uoms", "currencies"]
	for doctype in doctypes:
		try:
			client.delete_collection(_collection_name(site_id, doctype))
		except ValueError:
			pass


def _build_document_text(doctype: str, record: dict) -> str:
	"""Build searchable text from a record for embedding."""
	name = record.get("name", "")

	if doctype == "suppliers":
		parts = [name, record.get("supplier_name", ""), record.get("supplier_group", ""), record.get("country", "")]
	elif doctype == "items":
		parts = [name, record.get("item_name", ""), record.get("description", ""), record.get("item_group", "")]
	elif doctype == "accounts":
		parts = [name, record.get("account_name", ""), record.get("account_type", "")]
	elif doctype == "uoms":
		parts = [name]
	elif doctype == "currencies":
		parts = [name, record.get("symbol", "")]
	else:
		parts = [name]

	return " ".join(p for p in parts if p).strip()
