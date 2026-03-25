from pydantic import BaseModel


class SuggestRequest(BaseModel):
	field_type: str
	extracted_value: str
	top_k: int = 5


class SuggestBatchRequest(BaseModel):
	invoice_id: str


class Suggestion(BaseModel):
	name: str
	score: float
	source: str  # "history" or "vector"
	display_text: str = ""


class SuggestResponse(BaseModel):
	field_type: str
	extracted_value: str
	suggestions: list[Suggestion]


class ConfirmRequest(BaseModel):
	field_type: str
	extracted_value: str
	mapped_to: str
	invoice_id: str | None = None
	confidence: float | None = None


class MappingHistory(BaseModel):
	id: int
	field_type: str
	extracted_value: str
	mapped_to: str
	confidence: float | None = None
	invoice_file: str | None = None
	created_at: str


class InvoiceCreate(BaseModel):
	filename: str
	data: dict


class Invoice(BaseModel):
	id: str
	filename: str
	data: dict
	resolved: dict | None = None
	status: str = "pending"
	created_at: str
	updated_at: str
