"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StateBadge } from "@/components/state-badge"
import { type Event } from "@/lib/data/types"
import { useStore } from "@/lib/store"
import { format } from "date-fns"
import { Calendar, Users, MapPin } from "lucide-react"

export function EventCard({
  event,
  onClick,
  compact = false,
}: {
  event: Event
  onClick?: () => void
  compact?: boolean
}) {
  const { resources } = useStore()

  const requestedResourceNames = event.requested_resources
    .map((rr) => {
      const res = resources.find((r) => r._id === rr.resource_id)
      return res?.name || "Unknown"
    })
    .join(", ")

  return (
    <Card
      className={`bg-card border-border hover:border-primary/30 transition-colors cursor-pointer ${
        compact ? "" : ""
      }`}
      onClick={onClick}
    >
      <CardHeader className={compact ? "pb-2" : "pb-3"}>
        <div className="flex items-start justify-between gap-2">
          <CardTitle
            className={`text-foreground leading-snug ${
              compact ? "text-sm" : "text-base"
            }`}
          >
            {event.title}
          </CardTitle>
          <StateBadge state={event.state} />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {!compact && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {event.description}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {format(new Date(event.start_time), "MMM d, yyyy h:mm a")}
          </span>
          <span className="flex items-center gap-1">
            <Users className="h-3 w-3" />
            {event.participants} participants
          </span>
          {requestedResourceNames && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {requestedResourceNames}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="bg-secondary px-2 py-0.5 rounded text-secondary-foreground">
            {event.department}
          </span>
          <span className="bg-secondary px-2 py-0.5 rounded text-secondary-foreground">
            {event.school}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
