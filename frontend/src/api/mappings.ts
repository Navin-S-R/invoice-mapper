import type { BatchSuggestions, ConfirmRequest, SuggestResponse } from "@/types/mapping"
import { api } from "./client"

export const mappingsApi = {
  suggest: (siteId: string, fieldType: string, extractedValue: string, topK = 5) =>
    api.post<SuggestResponse>(`/sites/${siteId}/mappings/suggest`, {
      field_type: fieldType,
      extracted_value: extractedValue,
      top_k: topK,
    }),

  suggestBatch: (siteId: string, invoiceId: string) =>
    api.post<BatchSuggestions>(`/sites/${siteId}/mappings/suggest-batch`, { invoice_id: invoiceId }),

  confirm: (siteId: string, data: ConfirmRequest) => api.post(`/sites/${siteId}/mappings/confirm`, data),

  history: (siteId: string, fieldType?: string) =>
    api.get<unknown[]>(`/sites/${siteId}/mappings/history${fieldType ? `?field_type=${fieldType}` : ""}`),
}
