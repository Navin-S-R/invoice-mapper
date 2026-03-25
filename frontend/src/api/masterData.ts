import type { MasterDataStats } from "@/types/mapping"
import { api } from "./client"

export const masterDataApi = {
  stats: (siteId: string) => api.get<MasterDataStats>(`/sites/${siteId}/master-data/stats`),

  list: (siteId: string, doctype: string, limit = 1000, offset = 0) =>
    api.get<{ records: Record<string, string>[]; total: number }>(
      `/sites/${siteId}/master-data/${doctype}?limit=${limit}&offset=${offset}`
    ),

  importCsv: (siteId: string, doctype: string, file: File) =>
    api.upload<{ imported: number; doctype: string }>(`/sites/${siteId}/master-data/${doctype}/import-csv`, file),

  syncAll: (siteId: string) => api.post<{ synced: Record<string, number> }>(`/sites/${siteId}/master-data/sync`),

  syncDoctype: (siteId: string, doctype: string) =>
    api.post<{ synced: Record<string, number> }>(`/sites/${siteId}/master-data/${doctype}/sync`),
}
