import sqlite3

from backend.models.mapping import MappingHistory


def find_by_extracted_value(
	conn: sqlite3.Connection, field_type: str, extracted_value: str
) -> list[MappingHistory]:
	rows = conn.execute(
		"""
		SELECT * FROM mapping_history
		WHERE field_type = ? AND extracted_value = ?
		ORDER BY created_at DESC
		""",
		(field_type, extracted_value),
	).fetchall()
	return [MappingHistory(**dict(r)) for r in rows]


def find_similar(conn: sqlite3.Connection, field_type: str, value: str, limit: int = 5) -> list[MappingHistory]:
	rows = conn.execute(
		"""
		SELECT * FROM mapping_history
		WHERE field_type = ? AND extracted_value LIKE ?
		ORDER BY created_at DESC
		LIMIT ?
		""",
		(field_type, f"%{value}%", limit),
	).fetchall()
	return [MappingHistory(**dict(r)) for r in rows]


def save_mapping(
	conn: sqlite3.Connection,
	field_type: str,
	extracted_value: str,
	mapped_to: str,
	confidence: float | None = None,
	invoice_file: str | None = None,
) -> None:
	conn.execute(
		"""
		INSERT INTO mapping_history (field_type, extracted_value, mapped_to, confidence, invoice_file)
		VALUES (?, ?, ?, ?, ?)
		ON CONFLICT(field_type, extracted_value, mapped_to)
		DO UPDATE SET confidence = excluded.confidence, created_at = datetime('now')
		""",
		(field_type, extracted_value, mapped_to, confidence, invoice_file),
	)
	conn.commit()


def list_history(
	conn: sqlite3.Connection,
	field_type: str | None = None,
	limit: int = 100,
	offset: int = 0,
) -> list[MappingHistory]:
	if field_type:
		rows = conn.execute(
			"SELECT * FROM mapping_history WHERE field_type = ? ORDER BY created_at DESC LIMIT ? OFFSET ?",
			(field_type, limit, offset),
		).fetchall()
	else:
		rows = conn.execute(
			"SELECT * FROM mapping_history ORDER BY created_at DESC LIMIT ? OFFSET ?",
			(limit, offset),
		).fetchall()
	return [MappingHistory(**dict(r)) for r in rows]
