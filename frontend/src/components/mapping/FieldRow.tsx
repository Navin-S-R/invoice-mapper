import { ConfidenceBadge } from "./ConfidenceBadge"
import type { ConfidenceField } from "@/types/invoice"

interface FieldRowProps {
  label: string
  field?: ConfidenceField | null
  children?: React.ReactNode
}

export function FieldRow({ label, field, children }: FieldRowProps) {
  const value = field?.value ?? ""
  const confidence = field?.confidence_score ?? 0

  return (
    <div className="grid grid-cols-[160px_1fr_60px_auto] items-center gap-3 py-2">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <span className="text-sm truncate" title={String(value)}>
        {String(value) || <span className="text-muted-foreground italic">empty</span>}
      </span>
      <ConfidenceBadge score={confidence} />
      <div className="min-w-[200px]">{children}</div>
    </div>
  )
}
