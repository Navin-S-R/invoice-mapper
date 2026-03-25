import { useState, useEffect, useCallback } from "react"
import { BrowserRouter, Routes, Route } from "react-router-dom"
import { AppShell } from "@/components/layout/AppShell"
import { DashboardPage } from "@/pages/DashboardPage"
import { InvoicesPage } from "@/pages/InvoicesPage"
import { MasterDataPage } from "@/pages/MasterDataPage"
import { HistoryPage } from "@/pages/HistoryPage"
import { SiteContext } from "@/hooks/useSite"
import { sitesApi } from "@/api/sites"
import type { Site } from "@/types/mapping"

function App() {
  const [sites, setSites] = useState<Site[]>([])
  const [currentSite, setCurrentSite] = useState<Site | null>(null)

  const refreshSites = useCallback(async () => {
    const list = await sitesApi.list()
    setSites(list)
    return list
  }, [])

  useEffect(() => {
    refreshSites().then((list) => {
      if (list.length > 0 && !currentSite) {
        setCurrentSite(list[0])
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshSites])

  return (
    <SiteContext.Provider value={{ sites, currentSite, setCurrentSite, refreshSites }}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/invoices" element={<InvoicesPage />} />
            <Route path="/invoices/:invoiceId" element={<InvoicesPage />} />
            <Route path="/master-data" element={<MasterDataPage />} />
            <Route path="/history" element={<HistoryPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SiteContext.Provider>
  )
}

export default App
