import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Upload, RefreshCw } from "lucide-react"
import { masterDataApi } from "@/api/masterData"
import { useSite } from "@/hooks/useSite"
import type { MasterDataStats } from "@/types/mapping"

const DOCTYPES = [
  { key: "suppliers", label: "Suppliers", columns: ["name", "supplier_name", "supplier_group", "country"] },
  { key: "items", label: "Items", columns: ["name", "item_name", "item_group", "stock_uom"] },
  { key: "accounts", label: "Accounts", columns: ["name", "account_name", "account_type"] },
  { key: "uoms", label: "UOMs", columns: ["name"] },
  { key: "currencies", label: "Currencies", columns: ["name", "symbol"] },
]

export function MasterDataManager() {
  const { currentSite } = useSite()
  const [stats, setStats] = useState<MasterDataStats | null>(null)
  const [activeTab, setActiveTab] = useState("suppliers")
  const [records, setRecords] = useState<Record<string, string>[]>([])
  const [syncing, setSyncing] = useState(false)

  const loadStats = useCallback(async () => {
    if (!currentSite) return
    const s = await masterDataApi.stats(currentSite.id)
    setStats(s)
  }, [currentSite])

  const loadRecords = useCallback(
    async (doctype: string) => {
      if (!currentSite) return
      const res = await masterDataApi.list(currentSite.id, doctype)
      setRecords(res.records)
    },
    [currentSite]
  )

  useEffect(() => {
    loadStats()
  }, [loadStats])

  useEffect(() => {
    loadRecords(activeTab)
  }, [activeTab, loadRecords])

  const handleCsvImport = async (doctype: string) => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".csv"
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file || !currentSite) return
      try {
        const result = await masterDataApi.importCsv(currentSite.id, doctype, file)
        alert(`Imported ${result.imported} ${doctype} records`)
        loadStats()
        loadRecords(doctype)
      } catch (err) {
        alert(err instanceof Error ? err.message : "Import failed")
      }
    }
    input.click()
  }

  const handleSync = async () => {
    if (!currentSite) return
    setSyncing(true)
    try {
      const result = await masterDataApi.syncAll(currentSite.id)
      alert(`Synced: ${JSON.stringify(result.synced)}`)
      loadStats()
      loadRecords(activeTab)
    } catch (err) {
      alert(err instanceof Error ? err.message : "Sync failed")
    }
    setSyncing(false)
  }

  if (!currentSite) {
    return <p className="text-center text-muted-foreground py-12">Select a site to manage master data</p>
  }

  const activeDt = DOCTYPES.find((d) => d.key === activeTab)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Master Data</h2>
        <Button variant="outline" onClick={handleSync} disabled={syncing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
          Sync from ERPNext
        </Button>
      </div>

      {stats && (
        <div className="flex gap-3">
          {DOCTYPES.map((dt) => (
            <Badge key={dt.key} variant="secondary" className="text-sm">
              {dt.label}: {stats[dt.key as keyof MasterDataStats]}
            </Badge>
          ))}
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex items-center justify-between">
          <TabsList>
            {DOCTYPES.map((dt) => (
              <TabsTrigger key={dt.key} value={dt.key}>
                {dt.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <Button variant="outline" size="sm" onClick={() => handleCsvImport(activeTab)}>
            <Upload className="mr-2 h-4 w-4" />
            Import CSV
          </Button>
        </div>

        {DOCTYPES.map((dt) => (
          <TabsContent key={dt.key} value={dt.key}>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{dt.label}</CardTitle>
              </CardHeader>
              <CardContent>
                {records.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No {dt.label.toLowerCase()} loaded. Import a CSV or sync from ERPNext.
                  </p>
                ) : (
                  <div className="rounded-md border max-h-[500px] overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {(activeDt?.columns ?? dt.columns).map((col) => (
                            <TableHead key={col}>{col}</TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {records.slice(0, 100).map((r, i) => (
                          <TableRow key={i}>
                            {(activeDt?.columns ?? dt.columns).map((col) => (
                              <TableCell key={col} className="text-sm">
                                {r[col] ?? ""}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
