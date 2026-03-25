import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Download, CheckCircle } from "lucide-react"
import { FieldRow } from "@/components/mapping/FieldRow"
import { LinkFieldMapper } from "@/components/mapping/LinkFieldMapper"
import { ItemTable } from "@/components/mapping/ItemTable"
import { TaxTable } from "@/components/mapping/TaxTable"
import { ConfidenceBadge } from "@/components/mapping/ConfidenceBadge"
import { invoicesApi } from "@/api/invoices"
import { mappingsApi } from "@/api/mappings"
import type { Invoice, InvoiceData, ConfidenceField } from "@/types/invoice"
import type { Suggestion } from "@/types/mapping"

interface InvoiceViewerProps {
  siteId: string
  invoiceId: string
}

export function InvoiceViewer({ siteId, invoiceId }: InvoiceViewerProps) {
  const navigate = useNavigate()
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [suggestions, setSuggestions] = useState<Record<string, Suggestion[]>>({})
  const [confirmed, setConfirmed] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const inv = await invoicesApi.get(siteId, invoiceId)
        setInvoice(inv)
        const sug = await mappingsApi.suggestBatch(siteId, invoiceId)
        setSuggestions(sug)

        // Auto-fill history matches (score === 1.0)
        const autoConfirmed: Record<string, string> = {}
        for (const [path, sugs] of Object.entries(sug)) {
          const historyMatch = sugs.find((s) => s.source === "history" && s.score === 1.0)
          if (historyMatch) {
            autoConfirmed[path] = historyMatch.name
          }
        }
        setConfirmed(autoConfirmed)
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [siteId, invoiceId])

  const handleConfirm = useCallback(
    async (path: string, fieldType: string, extractedValue: string, mappedTo: string) => {
      setConfirmed((prev) => ({ ...prev, [path]: mappedTo }))
      try {
        await mappingsApi.confirm(siteId, {
          field_type: fieldType,
          extracted_value: extractedValue,
          mapped_to: mappedTo,
          invoice_id: invoiceId,
        })
      } catch (e) {
        console.error("Failed to save mapping:", e)
      }
    },
    [siteId, invoiceId]
  )

  const handleClear = useCallback((path: string) => {
    setConfirmed((prev) => {
      const next = { ...prev }
      delete next[path]
      return next
    })
  }, [])

  const handleResolve = async () => {
    if (!invoice) return
    try {
      const resolved = await invoicesApi.resolve(siteId, invoiceId)
      const blob = new Blob([JSON.stringify(resolved, null, 2)], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `resolved_${invoice.filename}`
      a.click()
      URL.revokeObjectURL(url)
      navigate("/invoices")
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to resolve")
    }
  }

  if (loading) return <div className="text-center py-12 text-muted-foreground">Loading invoice...</div>
  if (!invoice) return <div className="text-center py-12 text-destructive">Invoice not found</div>

  const data = invoice.data as InvoiceData
  const items = (data.items ?? []) as InvoiceData["items"]
  const taxes = (data.taxes ?? []) as InvoiceData["taxes"]

  // Count mapped vs total link fields
  const totalLinkFields =
    2 + // supplier + currency
    (items?.length ?? 0) * 2 + // item_code + uom per item
    (taxes?.length ?? 0) // account_head per tax
  const mappedCount = Object.keys(confirmed).length
  const allMapped = mappedCount >= totalLinkFields

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">{invoice.filename}</h2>
          <p className="text-sm text-muted-foreground">
            Uploaded {new Date(invoice.created_at).toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={allMapped ? "default" : "secondary"}>
            {mappedCount}/{totalLinkFields} fields mapped
          </Badge>
          <Button onClick={handleResolve} disabled={mappedCount === 0}>
            {allMapped ? <CheckCircle className="mr-2 h-4 w-4" /> : <Download className="mr-2 h-4 w-4" />}
            Resolve & Download
          </Button>
        </div>
      </div>

      {/* Header Fields */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Invoice Header</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          <FieldRow label="Supplier" field={data.supplier as ConfidenceField}>
            <LinkFieldMapper
              siteId={siteId}
              fieldType="supplier"
              extractedValue={String((data.supplier as ConfidenceField)?.value ?? "")}
              initialSuggestions={suggestions["supplier"] ?? []}
              confirmedValue={confirmed["supplier"]}
              onConfirm={(v) =>
                handleConfirm("supplier", "supplier", String((data.supplier as ConfidenceField)?.value ?? ""), v)
              }
              onClear={() => handleClear("supplier")}
            />
          </FieldRow>
          <FieldRow label="Supplier Name" field={data.supplier_name as ConfidenceField} />
          <Separator />
          <FieldRow label="Bill No" field={data.bill_no as ConfidenceField} />
          <FieldRow label="Posting Date" field={data.posting_date as ConfidenceField} />
          <FieldRow label="Due Date" field={data.due_date as ConfidenceField} />
          <Separator />
          <FieldRow label="Currency" field={data.currency as ConfidenceField}>
            <LinkFieldMapper
              siteId={siteId}
              fieldType="currency"
              extractedValue={String((data.currency as ConfidenceField)?.value ?? "")}
              initialSuggestions={suggestions["currency"] ?? []}
              confirmedValue={confirmed["currency"]}
              onConfirm={(v) =>
                handleConfirm("currency", "currency", String((data.currency as ConfidenceField)?.value ?? ""), v)
              }
              onClear={() => handleClear("currency")}
            />
          </FieldRow>
          <Separator />
          <div className="grid grid-cols-3 gap-4 pt-2">
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Total</p>
              <p className="text-lg font-semibold">{String((data.total as ConfidenceField<number>)?.value ?? "-")}</p>
              <ConfidenceBadge score={(data.total as ConfidenceField<number>)?.confidence_score ?? 0} />
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Discount</p>
              <p className="text-lg font-semibold">
                {String((data.discount_amount as ConfidenceField<number>)?.value ?? "-")}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Grand Total</p>
              <p className="text-lg font-semibold">
                {String((data.grand_total as ConfidenceField<number>)?.value ?? "-")}
              </p>
              <ConfidenceBadge score={(data.grand_total as ConfidenceField<number>)?.confidence_score ?? 0} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Items */}
      {items && items.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Line Items ({items.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <ItemTable
              items={items}
              siteId={siteId}
              suggestions={suggestions}
              confirmedMappings={confirmed}
              onConfirm={handleConfirm}
              onClear={handleClear}
            />
          </CardContent>
        </Card>
      )}

      {/* Taxes */}
      {taxes && taxes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Taxes ({taxes.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <TaxTable
              taxes={taxes}
              siteId={siteId}
              suggestions={suggestions}
              confirmedMappings={confirmed}
              onConfirm={handleConfirm}
              onClear={handleClear}
            />
          </CardContent>
        </Card>
      )}
    </div>
  )
}
