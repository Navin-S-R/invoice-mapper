export interface ConfidenceField<T = string> {
  value: T
  confidence_score: number
}

export interface InvoiceData {
  [key: string]: unknown
  doctype?: ConfidenceField
  supplier?: ConfidenceField
  supplier_name?: ConfidenceField
  posting_date?: ConfidenceField
  due_date?: ConfidenceField
  bill_no?: ConfidenceField
  bill_date?: ConfidenceField
  currency?: ConfidenceField
  items?: InvoiceItem[]
  taxes?: InvoiceTax[]
  total?: ConfidenceField<number>
  grand_total?: ConfidenceField<number>
  discount_amount?: ConfidenceField<number>
}

export interface InvoiceItem {
  item_code?: ConfidenceField
  item_name?: ConfidenceField
  description?: ConfidenceField
  qty?: ConfidenceField<number>
  uom?: ConfidenceField
  rate?: ConfidenceField<number>
  amount?: ConfidenceField<number>
  hsn_sac?: ConfidenceField
}

export interface InvoiceTax {
  charge_type?: ConfidenceField
  account_head?: ConfidenceField
  description?: ConfidenceField
  rate?: ConfidenceField<number>
  tax_amount?: ConfidenceField<number>
}

export interface Invoice {
  id: string
  filename: string
  data: InvoiceData
  resolved: Record<string, unknown> | null
  status: string
  created_at: string
  updated_at: string
}
