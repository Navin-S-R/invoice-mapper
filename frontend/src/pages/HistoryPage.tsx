import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useSite } from "@/hooks/useSite"
import { mappingsApi } from "@/api/mappings"

interface MappingRecord {
  id: number
  field_type: string
  extracted_value: string
  mapped_to: string
  confidence: number | null
  invoice_file: string | null
  created_at: string
}

const FIELD_TYPES = ["all", "supplier", "item_code", "account_head", "uom", "currency"]

export function HistoryPage() {
  const { currentSite } = useSite()
  const [history, setHistory] = useState<MappingRecord[]>([])
  const [filter, setFilter] = useState("all")

  useEffect(() => {
    if (!currentSite) return
    const ft = filter === "all" ? undefined : filter
    mappingsApi.history(currentSite.id, ft).then((data) => setHistory(data as MappingRecord[])).catch(console.error)
  }, [currentSite, filter])

  if (!currentSite) {
    return <p className="text-center text-muted-foreground py-12">Select a site first</p>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Mapping History</h2>
        <Select
          value={filter}
          onValueChange={(v) => { if (v) setFilter(v) }}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FIELD_TYPES.map((ft) => (
              <SelectItem key={ft} value={ft}>
                {ft === "all" ? "All field types" : ft}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {history.length} mapping{history.length !== 1 ? "s" : ""}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No mapping history yet.</p>
          ) : (
            <div className="rounded-md border max-h-[600px] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Field Type</TableHead>
                    <TableHead>Extracted Value</TableHead>
                    <TableHead>Mapped To</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((h) => (
                    <TableRow key={h.id}>
                      <TableCell>
                        <Badge variant="outline">{h.field_type}</Badge>
                      </TableCell>
                      <TableCell className="text-sm font-mono">{h.extracted_value}</TableCell>
                      <TableCell className="text-sm font-medium">{h.mapped_to}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(h.created_at).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
