import type { Invoice } from "@/types/invoice"
import { api } from "./client"

export const invoicesApi = {
  list: (siteId: string) => api.get<Invoice[]>(`/sites/${siteId}/invoices`),

  get: (siteId: string, invoiceId: string) => api.get<Invoice>(`/sites/${siteId}/invoices/${invoiceId}`),

  upload: (siteId: string, filename: string, data: Record<string, unknown>) =>
    api.post<Invoice>(`/sites/${siteId}/invoices`, { filename, data }),

  delete: (siteId: string, invoiceId: string) => api.delete(`/sites/${siteId}/invoices/${invoiceId}`),

  resolve: (siteId: string, invoiceId: string) =>
    api.post<Record<string, unknown>>(`/sites/${siteId}/invoices/${invoiceId}/resolve`),

  getResolved: (siteId: string, invoiceId: string) =>
    api.get<Record<string, unknown>>(`/sites/${siteId}/invoices/${invoiceId}/resolved`),
}
