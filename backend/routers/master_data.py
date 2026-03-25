from fastapi import APIRouter, HTTPException, UploadFile, File

from backend.db.engine import get_global_db, get_site_db
from backend.db import master_data_repo, site_repo
from backend.models.master_data import DOCTYPE_MODELS
from backend.services import master_data_sync

router = APIRouter(prefix="/api/sites/{site_id}/master-data", tags=["master-data"])

VALID_DOCTYPES = list(DOCTYPE_MODELS.keys())


def _validate_site(site_id: str) -> None:
	with get_global_db() as conn:
		if not site_repo.get_site(conn, site_id):
			raise HTTPException(status_code=404, detail=f"Site '{site_id}' not found")


def _validate_doctype(doctype: str) -> None:
	if doctype not in VALID_DOCTYPES:
		raise HTTPException(status_code=400, detail=f"Invalid doctype. Must be one of: {VALID_DOCTYPES}")


@router.get("/stats")
def get_stats(site_id: str):
	_validate_site(site_id)
	with get_site_db(site_id) as conn:
		return {dt: master_data_repo.count_records(conn, dt) for dt in VALID_DOCTYPES}


@router.get("/{doctype}")
def list_records(site_id: str, doctype: str, limit: int = 1000, offset: int = 0):
	_validate_site(site_id)
	_validate_doctype(doctype)
	with get_site_db(site_id) as conn:
		records = master_data_repo.list_records(conn, doctype, limit, offset)
		total = master_data_repo.count_records(conn, doctype)
		return {"records": records, "total": total}


@router.post("/{doctype}/import-csv")
async def import_csv(site_id: str, doctype: str, file: UploadFile = File(...)):
	_validate_site(site_id)
	_validate_doctype(doctype)

	content = await file.read()
	csv_text = content.decode("utf-8-sig")

	with get_site_db(site_id) as conn:
		count = master_data_sync.import_csv(conn, site_id, doctype, csv_text)

	return {"imported": count, "doctype": doctype}


@router.post("/sync")
async def sync_all(site_id: str):
	with get_global_db() as gconn:
		site = site_repo.get_site(gconn, site_id)
		if not site:
			raise HTTPException(status_code=404, detail=f"Site '{site_id}' not found")
		if not site.url or not site.api_key or not site.api_secret:
			raise HTTPException(status_code=400, detail="Site ERPNext credentials not configured")

	with get_site_db(site_id) as conn:
		results = await master_data_sync.sync_from_erpnext(
			conn, site_id, site.url, site.api_key, site.api_secret
		)

	return {"synced": results}


@router.post("/{doctype}/sync")
async def sync_doctype(site_id: str, doctype: str):
	_validate_doctype(doctype)
	with get_global_db() as gconn:
		site = site_repo.get_site(gconn, site_id)
		if not site:
			raise HTTPException(status_code=404, detail=f"Site '{site_id}' not found")
		if not site.url or not site.api_key or not site.api_secret:
			raise HTTPException(status_code=400, detail="Site ERPNext credentials not configured")

	with get_site_db(site_id) as conn:
		results = await master_data_sync.sync_from_erpnext(
			conn, site_id, site.url, site.api_key, site.api_secret, doctype=doctype
		)

	return {"synced": results}
