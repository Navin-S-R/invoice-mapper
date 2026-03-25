import { useState } from "react"
import { useSite } from "@/hooks/useSite"
import { sitesApi } from "@/api/sites"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Plus } from "lucide-react"

export function SiteSelector() {
  const { sites, currentSite, setCurrentSite, refreshSites } = useSite()
  const [open, setOpen] = useState(false)
  const [newSite, setNewSite] = useState({ id: "", name: "", url: "", api_key: "", api_secret: "" })

  const handleCreate = async () => {
    if (!newSite.id || !newSite.name) return
    try {
      const site = await sitesApi.create({
        id: newSite.id,
        name: newSite.name,
        url: newSite.url || undefined,
        api_key: newSite.api_key || undefined,
        api_secret: newSite.api_secret || undefined,
      })
      await refreshSites()
      setCurrentSite(site)
      setOpen(false)
      setNewSite({ id: "", name: "", url: "", api_key: "", api_secret: "" })
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to create site")
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Select
        value={currentSite?.id ?? ""}
        onValueChange={(v) => {
          if (!v) return
          const site = sites.find((s) => s.id === v)
          setCurrentSite(site ?? null)
        }}
      >
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="Select site..." />
        </SelectTrigger>
        <SelectContent>
          {sites.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          className="inline-flex items-center justify-center rounded-md border border-input bg-background h-8 w-8 hover:bg-accent hover:text-accent-foreground"
        >
          <Plus className="h-4 w-4" />
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Site</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="site-id">Site ID (slug)</Label>
              <Input
                id="site-id"
                placeholder="e.g. acme-erp"
                value={newSite.id}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewSite({ ...newSite, id: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="site-name">Display Name</Label>
              <Input
                id="site-name"
                placeholder="e.g. Acme Corp"
                value={newSite.name}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewSite({ ...newSite, name: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="site-url">ERPNext URL (optional)</Label>
              <Input
                id="site-url"
                placeholder="https://erp.acme.com"
                value={newSite.url}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewSite({ ...newSite, url: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="api-key">API Key (optional)</Label>
              <Input
                id="api-key"
                value={newSite.api_key}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewSite({ ...newSite, api_key: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="api-secret">API Secret (optional)</Label>
              <Input
                id="api-secret"
                type="password"
                value={newSite.api_secret}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewSite({ ...newSite, api_secret: e.target.value })}
              />
            </div>
            <Button onClick={handleCreate}>Create Site</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
