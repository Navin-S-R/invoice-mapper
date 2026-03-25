import { useState, useCallback } from "react"
import { Upload } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { invoicesApi } from "@/api/invoices"
import { useSite } from "@/hooks/useSite"

interface InvoiceUploadProps {
  onUploaded: (invoiceId: string) => void
}

export function InvoiceUpload({ onUploaded }: InvoiceUploadProps) {
  const { currentSite } = useSite()
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState("")

  const handleFile = useCallback(
    async (file: File) => {
      if (!currentSite) {
        setError("Please select a site first")
        return
      }
      setError("")
      try {
        const text = await file.text()
        const data = JSON.parse(text)
        const invoice = await invoicesApi.upload(currentSite.id, file.name, data)
        onUploaded(invoice.id)
      } catch (e) {
        setError(e instanceof Error ? e.message : "Invalid JSON file")
      }
    },
    [currentSite, onUploaded]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  return (
    <Card
      className={`border-2 border-dashed transition-colors cursor-pointer ${
        dragging ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50"
      }`}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => {
        const input = document.createElement("input")
        input.type = "file"
        input.accept = ".json"
        input.onchange = (e) => {
          const file = (e.target as HTMLInputElement).files?.[0]
          if (file) handleFile(file)
        }
        input.click()
      }}
    >
      <CardContent className="flex flex-col items-center gap-2 py-8">
        <Upload className="h-8 w-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Drop extracted invoice JSON here or click to browse</p>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </CardContent>
    </Card>
  )
}
