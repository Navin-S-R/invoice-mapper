import sqlite3

from backend.db import mapping_history_repo
from backend.models.mapping import Suggestion
from backend.models.master_data import LINK_FIELD_TO_COLLECTION
from backend.vectordb import store


def suggest(
	conn: sqlite3.Connection,
	site_id: str,
	field_type: str,
	extracted_value: str,
	top_k: int = 5,
) -> list[Suggestion]:
	"""Combine history lookup + vector search for field mapping suggestions."""
	if not extracted_value or not extracted_value.strip():
		return []

	doctype = LINK_FIELD_TO_COLLECTION.get(field_type)
	if not doctype:
		return []

	suggestions: list[Suggestion] = []
	seen_names: set[str] = set()

	# 1. History lookup — exact match gets highest priority
	history_matches = mapping_history_repo.find_by_extracted_value(conn, field_type, extracted_value)
	for h in history_matches:
		if h.mapped_to not in seen_names:
			suggestions.append(Suggestion(
				name=h.mapped_to,
				score=1.0,
				source="history",
				display_text=h.mapped_to,
			))
			seen_names.add(h.mapped_to)

	# 2. Vector search — fuzzy semantic match
	remaining = top_k - len(suggestions)
	if remaining > 0:
		vector_results = store.query_collection(site_id, doctype, extracted_value, top_k=remaining + 3)
		for vr in vector_results:
			if vr["name"] not in seen_names and len(suggestions) < top_k:
				suggestions.append(Suggestion(
					name=vr["name"],
					score=vr["score"],
					source="vector",
					display_text=vr.get("display_text", vr["name"]),
				))
				seen_names.add(vr["name"])

	return suggestions


def suggest_batch(
	conn: sqlite3.Connection,
	site_id: str,
	invoice_data: dict,
	top_k: int = 5,
) -> dict[str, list[Suggestion]]:
	"""Get suggestions for all Link fields in an invoice at once."""
	results: dict[str, list[Suggestion]] = {}

	# Top-level Link fields
	for field_type in ["supplier", "currency"]:
		value = _extract_value(invoice_data.get(field_type))
		if value:
			results[field_type] = suggest(conn, site_id, field_type, value, top_k)

	# Per-item Link fields
	items = invoice_data.get("items", [])
	for i, item in enumerate(items):
		for field_type in ["item_code", "uom"]:
			value = _extract_value(item.get(field_type))
			# For item_code, also try item_name if item_code is empty
			if not value and field_type == "item_code":
				value = _extract_value(item.get("item_name"))
			if value:
				path = f"items[{i}].{field_type}"
				results[path] = suggest(conn, site_id, field_type, value, top_k)

	# Per-tax Link fields
	taxes = invoice_data.get("taxes") or []
	for i, tax in enumerate(taxes):
		value = _extract_value(tax.get("account_head"))
		# Fallback: use tax description if account_head is empty
		if not value:
			value = _extract_value(tax.get("description"))
		if value:
			path = f"taxes[{i}].account_head"
			results[path] = suggest(conn, site_id, "account_head", value, top_k)

	return results


def _extract_value(field: dict | str | None) -> str:
	"""Extract the actual value from a {value, confidence_score} wrapper or plain string."""
	if field is None:
		return ""
	if isinstance(field, dict):
		val = field.get("value", "")
		return str(val).strip() if val else ""
	return str(field).strip()
