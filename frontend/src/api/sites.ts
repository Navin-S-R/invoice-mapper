import type { Site } from "@/types/mapping"
import { api } from "./client"

export const sitesApi = {
  list: () => api.get<Site[]>("/sites"),
  get: (id: string) => api.get<Site>(`/sites/${id}`),
  create: (data: { id: string; name: string; url?: string; api_key?: string; api_secret?: string }) =>
    api.post<Site>("/sites", data),
  update: (id: string, data: Partial<Site>) => api.put<Site>(`/sites/${id}`, data),
  delete: (id: string) => api.delete(`/sites/${id}`),
}
