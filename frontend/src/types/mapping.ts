export interface Suggestion {
  name: string
  score: number
  source: "history" | "vector"
  display_text: string
}

export interface SuggestResponse {
  field_type: string
  extracted_value: string
  suggestions: Suggestion[]
}

export type BatchSuggestions = Record<string, Suggestion[]>

export interface ConfirmRequest {
  field_type: string
  extracted_value: string
  mapped_to: string
  invoice_id?: string
  confidence?: number
}

export interface Site {
  id: string
  name: string
  url?: string | null
  api_key?: string | null
  api_secret?: string | null
  created_at: string
  updated_at: string
}

export interface MasterDataStats {
  suppliers: number
  items: number
  accounts: number
  uoms: number
  currencies: number
}
