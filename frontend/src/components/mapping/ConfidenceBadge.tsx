import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface ConfidenceBadgeProps {
  score: number
  className?: string
}

function getColor(score: number) {
  if (score >= 95) return "bg-green-100 text-green-800 border-green-200"
  if (score >= 80) return "bg-blue-100 text-blue-800 border-blue-200"
  if (score >= 60) return "bg-yellow-100 text-yellow-800 border-yellow-200"
  if (score >= 40) return "bg-orange-100 text-orange-800 border-orange-200"
  if (score > 0) return "bg-red-100 text-red-800 border-red-200"
  return "bg-gray-100 text-gray-500 border-gray-200"
}

export function ConfidenceBadge({ score, className }: ConfidenceBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn("text-xs font-mono tabular-nums", getColor(score), className)}
      title={`Confidence: ${score}%`}
    >
      {score}%
    </Badge>
  )
}
