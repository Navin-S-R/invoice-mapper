import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useSite } from "@/hooks/useSite"
import { invoicesApi } from "@/api/invoices"
import { InvoiceUpload } from "@/components/invoice/InvoiceUpload"
import { InvoiceViewer } from "@/components/invoice/InvoiceViewer"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { FileText, Trash2, ArrowLeft } from "lucide-react"
import type { Invoice } from "@/types/invoice"

export function InvoicesPage() {
  const { invoiceId } = useParams()
  const { currentSite } = useSite()
  const navigate = useNavigate()
  const [invoices, setInvoices] = useState<Invoice[]>([])

  useEffect(() => {
    if (!currentSite) return
    invoicesApi.list(currentSite.id).then(setInvoices).catch(console.error)
  }, [currentSite])

  if (!currentSite) {
    return <p className="text-center text-muted-foreground py-12">Select a site first</p>
  }

  // Single invoice view
  if (invoiceId) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/invoices")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to list
        </Button>
        <InvoiceViewer siteId={currentSite.id} invoiceId={invoiceId} />
      </div>
    )
  }

  // List view
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Invoices</h2>

      <InvoiceUpload onUploaded={(id) => navigate(`/invoices/${id}`)} />

      {invoices.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">No invoices uploaded yet.</p>
      ) : (
        <div className="space-y-2">
          {invoices.map((inv) => (
            <Card key={inv.id} className="hover:bg-accent/50 cursor-pointer" onClick={() => navigate(`/invoices/${inv.id}`)}>
              <CardContent className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{inv.filename}</p>
                    <p className="text-xs text-muted-foreground">{new Date(inv.created_at).toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={inv.status === "completed" ? "default" : "secondary"}>{inv.status}</Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={async (e: React.MouseEvent) => {
                      e.stopPropagation()
                      if (!confirm("Delete this invoice?")) return
                      await invoicesApi.delete(currentSite.id, inv.id)
                      setInvoices((prev) => prev.filter((i) => i.id !== inv.id))
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
