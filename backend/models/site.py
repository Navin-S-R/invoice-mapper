from pydantic import BaseModel


class SiteCreate(BaseModel):
	id: str
	name: str
	url: str | None = None
	api_key: str | None = None
	api_secret: str | None = None


class SiteUpdate(BaseModel):
	name: str | None = None
	url: str | None = None
	api_key: str | None = None
	api_secret: str | None = None


class Site(BaseModel):
	id: str
	name: str
	url: str | None = None
	api_key: str | None = None
	api_secret: str | None = None
	created_at: str
	updated_at: str
