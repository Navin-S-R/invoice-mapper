import { useState, useEffect, useCallback } from "react"
import { Check, Clock, Search, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command"
import { mappingsApi } from "@/api/mappings"
import type { Suggestion } from "@/types/mapping"

interface LinkFieldMapperProps {
  siteId: string
  fieldType: string
  extractedValue: string
  initialSuggestions?: Suggestion[]
  confirmedValue?: string
  onConfirm: (mappedTo: string) => void
  onClear?: () => void
  className?: string
}

export function LinkFieldMapper({
  siteId,
  fieldType,
  extractedValue,
  initialSuggestions = [],
  confirmedValue,
  onConfirm,
  onClear,
  className,
}: LinkFieldMapperProps) {
  const [open, setOpen] = useState(false)
  const [suggestions, setSuggestions] = useState<Suggestion[]>(initialSuggestions)
  const [searchQuery, setSearchQuery] = useState("")

  useEffect(() => {
    setSuggestions(initialSuggestions)
  }, [initialSuggestions])

  const handleSearch = useCallback(
    async (query: string) => {
      setSearchQuery(query)
      if (!query || query.length < 2) {
        setSuggestions(initialSuggestions)
        return
      }
      try {
        const res = await mappingsApi.suggest(siteId, fieldType, query)
        setSuggestions(res.suggestions)
      } catch {
        // keep existing suggestions on error
      }
    },
    [siteId, fieldType, initialSuggestions]
  )

  const handleSelect = (name: string) => {
    onConfirm(name)
    setOpen(false)
    setSearchQuery("")
  }

  if (confirmedValue) {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <div className="flex items-center gap-1.5 px-2 py-1 bg-green-50 border border-green-200 rounded-md text-sm">
          <Check className="h-3.5 w-3.5 text-green-600" />
          <span className="text-green-800 font-medium truncate max-w-[200px]">{confirmedValue}</span>
        </div>
        {onClear && (
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClear}>
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          "inline-flex items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm font-normal min-w-[200px] hover:bg-accent hover:text-accent-foreground",
          className
        )}
      >
        <span className="text-muted-foreground truncate">
          {extractedValue ? `Map "${extractedValue}"` : "Select..."}
        </span>
        <Search className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
      </PopoverTrigger>
      <PopoverContent className="w-[320px] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={`Search ${fieldType}...`}
            value={searchQuery}
            onValueChange={handleSearch}
          />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            {suggestions.length > 0 && (
              <CommandGroup>
                {suggestions.map((s) => (
                  <CommandItem
                    key={s.name}
                    value={s.name}
                    onSelect={() => handleSelect(s.name)}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {s.source === "history" ? (
                        <Clock className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                      ) : (
                        <Search className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                      )}
                      <span className="truncate">{s.name}</span>
                    </div>
                    <span className="text-xs text-muted-foreground ml-2 shrink-0">
                      {Math.round(s.score * 100)}%
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
