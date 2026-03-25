import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ConfidenceBadge } from "./ConfidenceBadge"
import { LinkFieldMapper } from "./LinkFieldMapper"
import type { InvoiceTax } from "@/types/invoice"
import type { Suggestion } from "@/types/mapping"

interface TaxTableProps {
  taxes: InvoiceTax[]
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

export function TaxTable({ taxes, siteId, suggestions, confirmedMappings, onConfirm, onClear }: TaxTableProps) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[40px]">#</TableHead>
            <TableHead>Description</TableHead>
            <TableHead className="w-[80px]">Rate</TableHead>
            <TableHead className="w-[100px]">Tax Amount</TableHead>
            <TableHead className="w-[60px]">Conf.</TableHead>
            <TableHead className="w-[260px]">Account Head (Map)</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {taxes.map((tax, i) => {
            const path = `taxes[${i}].account_head`
            const extracted = String(getVal(tax.account_head) || getVal(tax.description) || "")

            return (
              <TableRow key={i}>
                <TableCell className="font-mono text-xs text-muted-foreground">{i + 1}</TableCell>
                <TableCell className="text-sm">{String(getVal(tax.description))}</TableCell>
                <TableCell className="text-sm">{String(getVal(tax.rate))}%</TableCell>
                <TableCell className="text-sm">{String(getVal(tax.tax_amount))}</TableCell>
                <TableCell>
                  <ConfidenceBadge score={getConf(tax.description)} />
                </TableCell>
                <TableCell>
                  <LinkFieldMapper
                    siteId={siteId}
                    fieldType="account_head"
                    extractedValue={extracted}
                    initialSuggestions={suggestions[path] ?? []}
                    confirmedValue={confirmedMappings[path]}
                    onConfirm={(v) => onConfirm(path, "account_head", extracted, v)}
                    onClear={() => onClear(path)}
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
