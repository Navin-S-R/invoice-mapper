import sqlite3

GLOBAL_SCHEMA = """
CREATE TABLE IF NOT EXISTS sites (
	id          TEXT PRIMARY KEY,
	name        TEXT NOT NULL,
	url         TEXT,
	api_key     TEXT,
	api_secret  TEXT,
	created_at  TEXT NOT NULL DEFAULT (datetime('now')),
	updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
"""

SITE_SCHEMA = """
CREATE TABLE IF NOT EXISTS suppliers (
	name            TEXT PRIMARY KEY,
	supplier_name   TEXT DEFAULT '',
	supplier_group  TEXT DEFAULT '',
	country         TEXT DEFAULT '',
	gstin           TEXT DEFAULT '',
	updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS items (
	name        TEXT PRIMARY KEY,
	item_name   TEXT DEFAULT '',
	item_group  TEXT DEFAULT '',
	description TEXT DEFAULT '',
	stock_uom   TEXT DEFAULT '',
	updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS accounts (
	name            TEXT PRIMARY KEY,
	account_name    TEXT DEFAULT '',
	account_type    TEXT DEFAULT '',
	parent_account  TEXT DEFAULT '',
	is_group        INTEGER DEFAULT 0,
	updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS uoms (
	name        TEXT PRIMARY KEY,
	updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS currencies (
	name        TEXT PRIMARY KEY,
	symbol      TEXT DEFAULT '',
	updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mapping_history (
	id              INTEGER PRIMARY KEY AUTOINCREMENT,
	field_type      TEXT NOT NULL,
	extracted_value TEXT NOT NULL,
	mapped_to       TEXT NOT NULL,
	confidence      REAL,
	invoice_file    TEXT,
	created_at      TEXT NOT NULL DEFAULT (datetime('now')),
	UNIQUE(field_type, extracted_value, mapped_to)
);

CREATE INDEX IF NOT EXISTS idx_mapping_lookup ON mapping_history(field_type, extracted_value);

CREATE TABLE IF NOT EXISTS invoices (
	id          TEXT PRIMARY KEY,
	filename    TEXT NOT NULL,
	data        TEXT NOT NULL,
	resolved    TEXT,
	status      TEXT DEFAULT 'pending',
	created_at  TEXT NOT NULL DEFAULT (datetime('now')),
	updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
"""


def init_global_db(conn: sqlite3.Connection) -> None:
	conn.executescript(GLOBAL_SCHEMA)
	conn.commit()


def init_site_db(conn: sqlite3.Connection) -> None:
	conn.executescript(SITE_SCHEMA)
	conn.commit()
