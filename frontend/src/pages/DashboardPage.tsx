import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useSite } from "@/hooks/useSite"
import { masterDataApi } from "@/api/masterData"
import { invoicesApi } from "@/api/invoices"
import { InvoiceUpload } from "@/components/invoice/InvoiceUpload"
import type { Invoice } from "@/types/invoice"
import type { MasterDataStats } from "@/types/mapping"
import { FileText, Database, ArrowRight } from "lucide-react"

export function DashboardPage() {
  const { currentSite } = useSite()
  const navigate = useNavigate()
  const [stats, setStats] = useState<MasterDataStats | null>(null)
  const [invoices, setInvoices] = useState<Invoice[]>([])

  useEffect(() => {
    if (!currentSite) return
    masterDataApi.stats(currentSite.id).then(setStats).catch(console.error)
    invoicesApi.list(currentSite.id).then(setInvoices).catch(console.error)
  }, [currentSite])

  if (!currentSite) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-semibold mb-2">Welcome to Invoice Mapper</h2>
        <p className="text-muted-foreground">Create or select a site from the top-right to get started.</p>
      </div>
    )
  }

  const totalMasterData = stats ? Object.values(stats).reduce((a, b) => a + b, 0) : 0

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Dashboard - {currentSite.name}</h2>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Master Data Records</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalMasterData}</div>
            {stats && (
              <div className="flex flex-wrap gap-1 mt-2">
                {Object.entries(stats).map(([k, v]) => (
                  <Badge key={k} variant="secondary" className="text-xs">
                    {k}: {v}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Invoices</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{invoices.length}</div>
            <div className="flex gap-2 mt-2">
              <Badge variant="secondary">{invoices.filter((i) => i.status === "pending").length} pending</Badge>
              <Badge>{invoices.filter((i) => i.status === "completed").length} completed</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <InvoiceUpload onUploaded={(id) => navigate(`/invoices/${id}`)} />

      {invoices.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {invoices.slice(0, 5).map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between p-3 rounded-md border hover:bg-accent cursor-pointer"
                  onClick={() => navigate(`/invoices/${inv.id}`)}
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{inv.filename}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(inv.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={inv.status === "completed" ? "default" : "secondary"}>{inv.status}</Badge>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
