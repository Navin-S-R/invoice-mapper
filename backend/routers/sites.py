import shutil

from fastapi import APIRouter, HTTPException

from backend.config import settings
from backend.db.engine import get_global_db, get_site_db
from backend.db.schema import init_site_db
from backend.db import site_repo
from backend.models.site import Site, SiteCreate, SiteUpdate
from backend.vectordb.store import delete_site_collections

router = APIRouter(prefix="/api/sites", tags=["sites"])


@router.get("", response_model=list[Site])
def list_sites():
	with get_global_db() as conn:
		return site_repo.list_sites(conn)


@router.post("", response_model=Site, status_code=201)
def create_site(site: SiteCreate):
	with get_global_db() as conn:
		existing = site_repo.get_site(conn, site.id)
		if existing:
			raise HTTPException(status_code=409, detail=f"Site '{site.id}' already exists")
		result = site_repo.create_site(conn, site)

	# Initialize per-site database
	with get_site_db(site.id) as site_conn:
		init_site_db(site_conn)

	return result


@router.get("/{site_id}", response_model=Site)
def get_site(site_id: str):
	with get_global_db() as conn:
		site = site_repo.get_site(conn, site_id)
		if not site:
			raise HTTPException(status_code=404, detail=f"Site '{site_id}' not found")
		return site


@router.put("/{site_id}", response_model=Site)
def update_site(site_id: str, update: SiteUpdate):
	with get_global_db() as conn:
		site = site_repo.update_site(conn, site_id, update)
		if not site:
			raise HTTPException(status_code=404, detail=f"Site '{site_id}' not found")
		return site


@router.delete("/{site_id}", status_code=204)
def delete_site(site_id: str):
	with get_global_db() as conn:
		deleted = site_repo.delete_site(conn, site_id)
		if not deleted:
			raise HTTPException(status_code=404, detail=f"Site '{site_id}' not found")

	# Clean up site data
	delete_site_collections(site_id)
	site_dir = settings.data_dir / "sites" / site_id
	if site_dir.exists():
		shutil.rmtree(site_dir)
