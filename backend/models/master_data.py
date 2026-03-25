from pydantic import BaseModel


class Supplier(BaseModel):
	name: str
	supplier_name: str = ""
	supplier_group: str = ""
	country: str = ""
	gstin: str = ""


class Item(BaseModel):
	name: str
	item_name: str = ""
	item_group: str = ""
	description: str = ""
	stock_uom: str = ""


class Account(BaseModel):
	name: str
	account_name: str = ""
	account_type: str = ""
	parent_account: str = ""
	is_group: bool = False


class UOM(BaseModel):
	name: str


class Currency(BaseModel):
	name: str
	symbol: str = ""


DOCTYPE_MODELS = {
	"suppliers": Supplier,
	"items": Item,
	"accounts": Account,
	"uoms": UOM,
	"currencies": Currency,
}

LINK_FIELD_TO_COLLECTION = {
	"supplier": "suppliers",
	"item_code": "items",
	"account_head": "accounts",
	"uom": "uoms",
	"currency": "currencies",
}
