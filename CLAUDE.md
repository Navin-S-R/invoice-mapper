# CLAUDE.md — Invoice Mapper Project Context

## What this project does

Multi-tenant invoice field mapping tool that takes extracted invoice JSON (from invoice-extractor) and maps ERPNext Link fields (supplier, item_code, account_head, uom, currency) to actual master data records using vector search + historical memory.

## Architecture

- **Backend**: Python 3.11+, FastAPI on port 8001
- **Frontend**: React + Vite + TypeScript + Tailwind CSS + shadcn/ui (base-nova style) on port 5173
- **Vector DB**: ChromaDB (embedded, persistent) with sentence-transformers embeddings
- **Database**: SQLite (global DB for sites, per-site DB for master data + mapping history)
- **Multi-tenant**: Full isolation per site via separate SQLite files and ChromaDB collection prefixes

### Module Map

```
backend/
├── app.py                  # FastAPI app, CORS, lifespan
├── config.py               # pydantic-settings env config
├── __main__.py             # uvicorn entry point
├── models/                 # Pydantic models (site, master_data, mapping)
├── db/
│   ├── engine.py           # SQLite connection manager
│   ├── schema.py           # DDL for all tables
│   ├── site_repo.py        # CRUD for sites (global DB)
│   ├── master_data_repo.py # CRUD for master data (per-site)
│   └── mapping_history_repo.py  # CRUD for mapping history
├── vectordb/
│   ├── embeddings.py       # sentence-transformers singleton
│   └── store.py            # ChromaDB multi-tenant collections
├── services/
│   ├── suggestion.py       # Core: vector search + history merge
│   ├── master_data_sync.py # ERPNext API + CSV import
│   └── mapping_resolver.py # Produce resolved ERPNext-ready JSON
└── routers/
    ├── sites.py            # /api/sites/*
    ├── master_data.py      # /api/sites/{id}/master-data/*
    ├── invoices.py         # /api/sites/{id}/invoices/*
    └── mappings.py         # /api/sites/{id}/mappings/*

frontend/src/
├── api/                    # API client modules
├── components/
│   ├── layout/             # AppShell, SiteSelector
│   ├── invoice/            # InvoiceUpload, InvoiceViewer
│   ├── mapping/            # LinkFieldMapper, ConfidenceBadge, ItemTable, TaxTable, FieldRow
│   ├── master-data/        # MasterDataManager
│   └── ui/                 # shadcn/ui components
├── pages/                  # Dashboard, Invoices, MasterData, History
├── hooks/                  # useSite context
└── types/                  # TypeScript types
```

## How to Run

```bash
# Backend
cd invoice-mapper
source .venv/bin/activate
python -m backend

# Frontend (separate terminal)
cd invoice-mapper/frontend
nvm use 20
npm run dev
```

Backend: http://localhost:8001/docs (Swagger)
Frontend: http://localhost:5173

## Data Flow

1. Create a site (tenant)
2. Import master data (CSV or ERPNext API sync)
3. Upload extracted invoice JSON (from invoice-extractor)
4. Backend auto-suggests mappings (history + vector search)
5. User confirms/edits mappings in UI
6. Resolve → download clean ERPNext-ready JSON

## Directory Layout

```
data/           — Runtime data (gitignored)
├── global.db   — Sites table
├── sites/{id}/ — Per-site SQLite DBs
└── chroma/     — ChromaDB persistent storage
```

## Coding Conventions

- Python: Ruff (tabs, 120 chars, double quotes)
- TypeScript: shadcn/ui base-nova style (uses @base-ui/react, NOT Radix)
- Node: v20 via nvm
- Python: 3.11 via pyenv
