from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.config import settings
from backend.db.engine import get_global_db
from backend.db.schema import init_global_db
from backend.routers import invoices, mappings, master_data, sites


@asynccontextmanager
async def lifespan(app: FastAPI):
	# Initialize global database on startup
	settings.data_dir.mkdir(parents=True, exist_ok=True)
	with get_global_db() as conn:
		init_global_db(conn)
	yield


app = FastAPI(
	title="Invoice Mapper",
	description="Map invoice fields to ERPNext master data with vector search",
	version="0.1.0",
	lifespan=lifespan,
)

app.add_middleware(
	CORSMiddleware,
	allow_origins=[settings.frontend_url, "http://localhost:5173"],
	allow_credentials=True,
	allow_methods=["*"],
	allow_headers=["*"],
)

app.include_router(sites.router)
app.include_router(master_data.router)
app.include_router(invoices.router)
app.include_router(mappings.router)


@app.get("/api/health")
def health():
	return {"status": "ok"}
