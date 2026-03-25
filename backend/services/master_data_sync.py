import csv
import io
import sqlite3

import httpx

from backend.db import master_data_repo
from backend.models.master_data import DOCTYPE_MODELS
from backend.vectordb import store

# ERPNext API field lists per doctype
ERPNEXT_FIELDS = {
	"suppliers": ["name", "supplier_name", "supplier_group", "country"],
	"items": ["name", "item_name", "item_group", "description", "stock_uom"],
	"accounts": ["name", "account_name", "account_type", "parent_account", "is_group"],
	"uoms": ["name"],
	"currencies": ["name", "symbol"],
}

# ERPNext doctype names
ERPNEXT_DOCTYPE = {
	"suppliers": "Supplier",
	"items": "Item",
	"accounts": "Account",
	"uoms": "UOM",
	"currencies": "Currency",
}


def import_csv(conn: sqlite3.Connection, site_id: str, doctype: str, csv_content: str) -> int:
	"""Import master data from CSV content. Returns count of records imported."""
	model_cls = DOCTYPE_MODELS.get(doctype)
	if not model_cls:
		raise ValueError(f"Unknown doctype: {doctype}")

	reader = csv.DictReader(io.StringIO(csv_content))
	records = []
	for row in reader:
		# Validate each row against the Pydantic model
		cleaned = {k.strip(): v.strip() for k, v in row.items() if k.strip()}
		try:
			obj = model_cls(**cleaned)
			records.append(obj.model_dump())
		except Exception:
			# Skip invalid rows
			continue

	count = master_data_repo.upsert_records(conn, doctype, records)

	# Rebuild vector collection
	all_records = master_data_repo.get_all_for_embedding(conn, doctype)
	store.rebuild_collection(site_id, doctype, all_records)

	return count


async def sync_from_erpnext(
	conn: sqlite3.Connection,
	site_id: str,
	url: str,
	api_key: str,
	api_secret: str,
	doctype: str | None = None,
) -> dict[str, int]:
	"""Sync master data from ERPNext API. Returns counts per doctype."""
	doctypes = [doctype] if doctype else list(ERPNEXT_DOCTYPE.keys())
	results: dict[str, int] = {}

	headers = {"Authorization": f"token {api_key}:{api_secret}"}

	async with httpx.AsyncClient(timeout=60.0) as client:
		for dt in doctypes:
			erpnext_dt = ERPNEXT_DOCTYPE.get(dt)
			fields = ERPNEXT_FIELDS.get(dt, ["name"])
			if not erpnext_dt:
				continue

			fields_param = str(fields).replace("'", '"')
			api_url = f"{url.rstrip('/')}/api/resource/{erpnext_dt}"
			params = {"fields": fields_param, "limit_page_length": 0}

			try:
				resp = await client.get(api_url, headers=headers, params=params)
				resp.raise_for_status()
				data = resp.json().get("data", [])

				model_cls = DOCTYPE_MODELS[dt]
				records = []
				for item in data:
					try:
						obj = model_cls(**item)
						records.append(obj.model_dump())
					except Exception:
						continue

				count = master_data_repo.upsert_records(conn, dt, records)
				all_records = master_data_repo.get_all_for_embedding(conn, dt)
				store.rebuild_collection(site_id, dt, all_records)
				results[dt] = count
			except Exception as e:
				results[dt] = -1  # indicate error
				print(f"Error syncing {dt}: {e}")

	return results
