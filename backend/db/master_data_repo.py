import sqlite3
from typing import Any


def upsert_records(conn: sqlite3.Connection, table: str, records: list[dict[str, Any]]) -> int:
	if not records:
		return 0
	columns = list(records[0].keys())
	placeholders = ", ".join(["?"] * len(columns))
	col_names = ", ".join(columns)
	update_cols = ", ".join(f"{c} = excluded.{c}" for c in columns if c != "name")
	sql = f"""
		INSERT INTO {table} ({col_names}) VALUES ({placeholders})
		ON CONFLICT(name) DO UPDATE SET {update_cols}, updated_at = datetime('now')
	"""
	count = 0
	for record in records:
		conn.execute(sql, [record.get(c, "") for c in columns])
		count += 1
	conn.commit()
	return count


def list_records(conn: sqlite3.Connection, table: str, limit: int = 1000, offset: int = 0) -> list[dict]:
	rows = conn.execute(f"SELECT * FROM {table} ORDER BY name LIMIT ? OFFSET ?", (limit, offset)).fetchall()
	return [dict(r) for r in rows]


def count_records(conn: sqlite3.Connection, table: str) -> int:
	row = conn.execute(f"SELECT COUNT(*) as cnt FROM {table}").fetchone()
	return row["cnt"] if row else 0


def get_record(conn: sqlite3.Connection, table: str, name: str) -> dict | None:
	row = conn.execute(f"SELECT * FROM {table} WHERE name = ?", (name,)).fetchone()
	return dict(row) if row else None


def delete_all_records(conn: sqlite3.Connection, table: str) -> int:
	cursor = conn.execute(f"DELETE FROM {table}")
	conn.commit()
	return cursor.rowcount


def get_all_for_embedding(conn: sqlite3.Connection, table: str) -> list[dict]:
	"""Get all records with fields needed for embedding text generation."""
	rows = conn.execute(f"SELECT * FROM {table}").fetchall()
	return [dict(r) for r in rows]
