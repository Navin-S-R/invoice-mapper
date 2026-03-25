import json

from fastapi import APIRouter, HTTPException

from backend.db.engine import get_global_db, get_site_db
from backend.db import mapping_history_repo, site_repo
from backend.models.mapping import (
	ConfirmRequest,
	MappingHistory,
	SuggestBatchRequest,
	SuggestRequest,
	SuggestResponse,
	Suggestion,
)
from backend.services import suggestion as suggestion_service

router = APIRouter(prefix="/api/sites/{site_id}/mappings", tags=["mappings"])


def _validate_site(site_id: str) -> None:
	with get_global_db() as conn:
		if not site_repo.get_site(conn, site_id):
			raise HTTPException(status_code=404, detail=f"Site '{site_id}' not found")


@router.post("/suggest", response_model=SuggestResponse)
def suggest(site_id: str, body: SuggestRequest):
	_validate_site(site_id)
	with get_site_db(site_id) as conn:
		suggestions = suggestion_service.suggest(
			conn, site_id, body.field_type, body.extracted_value, body.top_k
		)
	return SuggestResponse(
		field_type=body.field_type,
		extracted_value=body.extracted_value,
		suggestions=suggestions,
	)


@router.post("/suggest-batch", response_model=dict[str, list[Suggestion]])
def suggest_batch(site_id: str, body: SuggestBatchRequest):
	_validate_site(site_id)
	with get_site_db(site_id) as conn:
		# Get the invoice data
		row = conn.execute("SELECT data FROM invoices WHERE id = ?", (body.invoice_id,)).fetchone()
		if not row:
			raise HTTPException(status_code=404, detail="Invoice not found")
		invoice_data = json.loads(row["data"])
		return suggestion_service.suggest_batch(conn, site_id, invoice_data)


@router.post("/confirm", status_code=201)
def confirm_mapping(site_id: str, body: ConfirmRequest):
	_validate_site(site_id)
	with get_site_db(site_id) as conn:
		mapping_history_repo.save_mapping(
			conn,
			field_type=body.field_type,
			extracted_value=body.extracted_value,
			mapped_to=body.mapped_to,
			confidence=body.confidence,
			invoice_file=body.invoice_id,
		)
	return {"status": "confirmed"}


@router.get("/history", response_model=list[MappingHistory])
def get_history(site_id: str, field_type: str | None = None, limit: int = 100, offset: int = 0):
	_validate_site(site_id)
	with get_site_db(site_id) as conn:
		return mapping_history_repo.list_history(conn, field_type, limit, offset)
