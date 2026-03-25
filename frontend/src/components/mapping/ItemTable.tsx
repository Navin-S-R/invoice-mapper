import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ConfidenceBadge } from "./ConfidenceBadge"
import { LinkFieldMapper } from "./LinkFieldMapper"
import type { InvoiceItem } from "@/types/invoice"
import type { Suggestion } from "@/types/mapping"

interface ItemTableProps {
  items: InvoiceItem[]
  siteId: string
  suggestions: Record<string, Suggestion[]>
  confirmedMappings: Record<string, string>
  onConfirm: (path: string, fieldType: string, extractedValue: string, mappedTo: string) => void
  onClear: (path: string) => void
}

function getVal(field?: { value?: unknown; confidence_score?: number }) {
  return field?.value ?? ""
}

function getConf(field?: { confidence_score?: number }) {
  return field?.confidence_score ?? 0
}

export function ItemTable({ items, siteId, suggestions, confirmedMappings, onConfirm, onClear }: ItemTableProps) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[40px]">#</TableHead>
            <TableHead>Item Name</TableHead>
            <TableHead className="w-[80px]">Qty</TableHead>
            <TableHead className="w-[100px]">Rate</TableHead>
            <TableHead className="w-[100px]">Amount</TableHead>
            <TableHead className="w-[240px]">Item Code (Map)</TableHead>
            <TableHead className="w-[200px]">UOM (Map)</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item, i) => {
            const itemCodePath = `items[${i}].item_code`
            const uomPath = `items[${i}].uom`
            const itemCodeVal = String(getVal(item.item_code) || getVal(item.item_name) || "")
            const uomVal = String(getVal(item.uom) || "")

            return (
              <TableRow key={i}>
                <TableCell className="font-mono text-xs text-muted-foreground">{i + 1}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{String(getVal(item.item_name))}</span>
                    <ConfidenceBadge score={getConf(item.item_name)} />
                  </div>
                </TableCell>
                <TableCell className="text-sm">{String(getVal(item.qty))}</TableCell>
                <TableCell className="text-sm">{String(getVal(item.rate))}</TableCell>
                <TableCell className="text-sm">{String(getVal(item.amount))}</TableCell>
                <TableCell>
                  <LinkFieldMapper
                    siteId={siteId}
                    fieldType="item_code"
                    extractedValue={itemCodeVal}
                    initialSuggestions={suggestions[itemCodePath] ?? []}
                    confirmedValue={confirmedMappings[itemCodePath]}
                    onConfirm={(v) => onConfirm(itemCodePath, "item_code", itemCodeVal, v)}
                    onClear={() => onClear(itemCodePath)}
                  />
                </TableCell>
                <TableCell>
                  <LinkFieldMapper
                    siteId={siteId}
                    fieldType="uom"
                    extractedValue={uomVal}
                    initialSuggestions={suggestions[uomPath] ?? []}
                    confirmedValue={confirmedMappings[uomPath]}
                    onConfirm={(v) => onConfirm(uomPath, "uom", uomVal, v)}
                    onClear={() => onClear(uomPath)}
                  />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
