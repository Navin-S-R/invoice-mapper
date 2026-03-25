import json
import uuid

from fastapi import APIRouter, HTTPException

from backend.db.engine import get_global_db, get_site_db
from backend.db import site_repo
from backend.models.mapping import InvoiceCreate, Invoice
from backend.services import mapping_resolver

router = APIRouter(prefix="/api/sites/{site_id}/invoices", tags=["invoices"])


def _validate_site(site_id: str) -> None:
	with get_global_db() as conn:
		if not site_repo.get_site(conn, site_id):
			raise HTTPException(status_code=404, detail=f"Site '{site_id}' not found")


@router.post("", response_model=Invoice, status_code=201)
def upload_invoice(site_id: str, body: InvoiceCreate):
	_validate_site(site_id)
	invoice_id = str(uuid.uuid4())
	with get_site_db(site_id) as conn:
		conn.execute(
			"INSERT INTO invoices (id, filename, data, status) VALUES (?, ?, ?, ?)",
			(invoice_id, body.filename, json.dumps(body.data), "pending"),
		)
		conn.commit()
		row = conn.execute("SELECT * FROM invoices WHERE id = ?", (invoice_id,)).fetchone()
		data = dict(row)
		data["data"] = json.loads(data["data"])
		if data["resolved"]:
			data["resolved"] = json.loads(data["resolved"])
		return Invoice(**data)


@router.get("", response_model=list[Invoice])
def list_invoices(site_id: str):
	_validate_site(site_id)
	with get_site_db(site_id) as conn:
		rows = conn.execute("SELECT * FROM invoices ORDER BY created_at DESC").fetchall()
		invoices = []
		for row in rows:
			data = dict(row)
			data["data"] = json.loads(data["data"])
			if data["resolved"]:
				data["resolved"] = json.loads(data["resolved"])
			invoices.append(Invoice(**data))
		return invoices


@router.get("/{invoice_id}", response_model=Invoice)
def get_invoice(site_id: str, invoice_id: str):
	_validate_site(site_id)
	with get_site_db(site_id) as conn:
		row = conn.execute("SELECT * FROM invoices WHERE id = ?", (invoice_id,)).fetchone()
		if not row:
			raise HTTPException(status_code=404, detail="Invoice not found")
		data = dict(row)
		data["data"] = json.loads(data["data"])
		if data["resolved"]:
			data["resolved"] = json.loads(data["resolved"])
		return Invoice(**data)


@router.delete("/{invoice_id}", status_code=204)
def delete_invoice(site_id: str, invoice_id: str):
	_validate_site(site_id)
	with get_site_db(site_id) as conn:
		cursor = conn.execute("DELETE FROM invoices WHERE id = ?", (invoice_id,))
		conn.commit()
		if cursor.rowcount == 0:
			raise HTTPException(status_code=404, detail="Invoice not found")


@router.post("/{invoice_id}/resolve", response_model=dict)
def resolve_invoice(site_id: str, invoice_id: str):
	_validate_site(site_id)
	with get_site_db(site_id) as conn:
		row = conn.execute("SELECT * FROM invoices WHERE id = ?", (invoice_id,)).fetchone()
		if not row:
			raise HTTPException(status_code=404, detail="Invoice not found")

		invoice_data = json.loads(row["data"])
		resolved = mapping_resolver.resolve_invoice(conn, invoice_data)

		conn.execute(
			"UPDATE invoices SET resolved = ?, status = 'completed', updated_at = datetime('now') WHERE id = ?",
			(json.dumps(resolved), invoice_id),
		)
		conn.commit()

		return resolved


@router.get("/{invoice_id}/resolved")
def get_resolved(site_id: str, invoice_id: str):
	_validate_site(site_id)
	with get_site_db(site_id) as conn:
		row = conn.execute("SELECT resolved FROM invoices WHERE id = ?", (invoice_id,)).fetchone()
		if not row:
			raise HTTPException(status_code=404, detail="Invoice not found")
		if not row["resolved"]:
			raise HTTPException(status_code=404, detail="Invoice not yet resolved")
		return json.loads(row["resolved"])
