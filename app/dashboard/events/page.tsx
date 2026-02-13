"use client"

import { useState } from "react"
import { useStore } from "@/lib/store"
import { EventCard } from "@/components/event-card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { EventState, STATE_LABELS } from "@/lib/data/types"
import { Search } from "lucide-react"

export default function AllEventsPage() {
  const { events } = useStore()
  const [search, setSearch] = useState("")
  const [stateFilter, setStateFilter] = useState<string>("ALL")

  const filtered = events.filter((e) => {
    const matchesSearch =
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.department.toLowerCase().includes(search.toLowerCase())
    const matchesState = stateFilter === "ALL" || e.state === stateFilter
    return matchesSearch && matchesState
  })

  const sorted = [...filtered].sort(
    (a, b) =>
      new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  )

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">All Events</h1>
        <p className="text-sm text-muted-foreground">
          Browse and filter all events across the institution
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search events..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-secondary border-border text-foreground placeholder:text-muted-foreground"
          />
        </div>
        <Select value={stateFilter} onValueChange={setStateFilter}>
          <SelectTrigger className="w-[180px] bg-secondary border-border text-foreground">
            <SelectValue placeholder="Filter by state" />
          </SelectTrigger>
          <SelectContent className="bg-card border-border">
            <SelectItem value="ALL" className="text-foreground">All States</SelectItem>
            {Object.values(EventState).map((state) => (
              <SelectItem key={state} value={state} className="text-foreground">
                {STATE_LABELS[state]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {sorted.length === 0 ? (
        <div className="flex items-center justify-center rounded-lg border border-border bg-card py-12">
          <p className="text-sm text-muted-foreground">No events match your filters</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {sorted.map((event) => (
            <EventCard key={event._id} event={event} />
          ))}
        </div>
      )}
    </div>
  )
}
