import sqlite3

from backend.models.site import Site, SiteCreate, SiteUpdate


def list_sites(conn: sqlite3.Connection) -> list[Site]:
	rows = conn.execute("SELECT * FROM sites ORDER BY created_at DESC").fetchall()
	return [Site(**dict(r)) for r in rows]


def get_site(conn: sqlite3.Connection, site_id: str) -> Site | None:
	row = conn.execute("SELECT * FROM sites WHERE id = ?", (site_id,)).fetchone()
	return Site(**dict(row)) if row else None


def create_site(conn: sqlite3.Connection, site: SiteCreate) -> Site:
	conn.execute(
		"INSERT INTO sites (id, name, url, api_key, api_secret) VALUES (?, ?, ?, ?, ?)",
		(site.id, site.name, site.url, site.api_key, site.api_secret),
	)
	conn.commit()
	return get_site(conn, site.id)  # type: ignore


def update_site(conn: sqlite3.Connection, site_id: str, update: SiteUpdate) -> Site | None:
	fields = []
	values = []
	for field, value in update.model_dump(exclude_unset=True).items():
		fields.append(f"{field} = ?")
		values.append(value)
	if not fields:
		return get_site(conn, site_id)
	fields.append("updated_at = datetime('now')")
	values.append(site_id)
	conn.execute(f"UPDATE sites SET {', '.join(fields)} WHERE id = ?", values)
	conn.commit()
	return get_site(conn, site_id)


def delete_site(conn: sqlite3.Connection, site_id: str) -> bool:
	cursor = conn.execute("DELETE FROM sites WHERE id = ?", (site_id,))
	conn.commit()
	return cursor.rowcount > 0
