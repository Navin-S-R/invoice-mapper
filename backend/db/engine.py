import sqlite3
from pathlib import Path

from backend.config import settings


def get_connection(db_path: Path) -> sqlite3.Connection:
	db_path.parent.mkdir(parents=True, exist_ok=True)
	conn = sqlite3.connect(str(db_path))
	conn.row_factory = sqlite3.Row
	conn.execute("PRAGMA journal_mode=WAL")
	conn.execute("PRAGMA foreign_keys=ON")
	return conn


def get_global_db() -> sqlite3.Connection:
	return get_connection(settings.global_db_path)


def get_site_db(site_id: str) -> sqlite3.Connection:
	return get_connection(settings.site_db_path(site_id))
