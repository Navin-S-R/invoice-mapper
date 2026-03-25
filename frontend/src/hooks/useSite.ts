import { createContext, useContext } from "react"
import type { Site } from "@/types/mapping"

interface SiteContextValue {
  sites: Site[]
  currentSite: Site | null
  setCurrentSite: (site: Site | null) => void
  refreshSites: () => Promise<Site[] | void>
}

export const SiteContext = createContext<SiteContextValue>({
  sites: [],
  currentSite: null,
  setCurrentSite: () => {},
  refreshSites: async () => {},
})

export const useSite = () => useContext(SiteContext)
