import sqlite3

from backend.db import mapping_history_repo


def resolve_invoice(conn: sqlite3.Connection, invoice_data: dict) -> dict:
	"""Produce a clean ERPNext-ready JSON by resolving all Link fields and stripping confidence wrappers."""
	resolved = {}

	# Simple fields — unwrap {value, confidence_score}
	for key, val in invoice_data.items():
		if key == "items":
			resolved["items"] = _resolve_items(conn, val)
		elif key == "taxes":
			resolved["taxes"] = _resolve_taxes(conn, val)
		elif isinstance(val, dict) and "value" in val:
			resolved[key] = val["value"]
		elif isinstance(val, dict):
			# Nested object (like supplier_address) — unwrap each field
			resolved[key] = {k: v.get("value", v) if isinstance(v, dict) and "value" in v else v for k, v in val.items()}
		else:
			resolved[key] = val

	# Resolve top-level Link fields from history
	for field_type in ["supplier", "currency"]:
		raw_value = _extract_value(invoice_data.get(field_type))
		if raw_value:
			mapped = _get_confirmed_mapping(conn, field_type, raw_value)
			if mapped:
				resolved[field_type] = mapped

	return resolved


def _resolve_items(conn: sqlite3.Connection, items: list) -> list[dict]:
	resolved_items = []
	for item in items:
		resolved_item = {}
		for key, val in item.items():
			if isinstance(val, dict) and "value" in val:
				resolved_item[key] = val["value"]
			else:
				resolved_item[key] = val

		# Resolve item_code from item_name or item_code extracted value
		for field_type in ["item_code", "uom"]:
			raw = _extract_value(item.get(field_type))
			if not raw and field_type == "item_code":
				raw = _extract_value(item.get("item_name"))
			if raw:
				mapped = _get_confirmed_mapping(conn, field_type, raw)
				if mapped:
					resolved_item[field_type] = mapped

		resolved_items.append(resolved_item)
	return resolved_items


def _resolve_taxes(conn: sqlite3.Connection, taxes: list | None) -> list[dict]:
	if not taxes:
		return []
	resolved_taxes = []
	for tax in taxes:
		resolved_tax = {}
		for key, val in tax.items():
			if isinstance(val, dict) and "value" in val:
				resolved_tax[key] = val["value"]
			else:
				resolved_tax[key] = val

		# Resolve account_head
		raw = _extract_value(tax.get("account_head"))
		if not raw:
			raw = _extract_value(tax.get("description"))
		if raw:
			mapped = _get_confirmed_mapping(conn, "account_head", raw)
			if mapped:
				resolved_tax["account_head"] = mapped

		resolved_taxes.append(resolved_tax)
	return resolved_taxes


def _get_confirmed_mapping(conn: sqlite3.Connection, field_type: str, extracted_value: str) -> str | None:
	"""Get the most recent confirmed mapping for a field value."""
	matches = mapping_history_repo.find_by_extracted_value(conn, field_type, extracted_value)
	if matches:
		return matches[0].mapped_to
	return None


def _extract_value(field: dict | str | None) -> str:
	if field is None:
		return ""
	if isinstance(field, dict):
		val = field.get("value", "")
		return str(val).strip() if val else ""
	return str(field).strip()
