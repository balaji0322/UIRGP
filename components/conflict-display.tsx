import { type ConflictResponse } from "@/lib/data/types"
import { format } from "date-fns"
import { AlertTriangle } from "lucide-react"

export function ConflictDisplay({
  conflicts,
}: {
  conflicts: ConflictResponse
}) {
  if (conflicts.status === "CLEAR") return null

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
      {conflicts.conflicts.map((c, i) => (
        <div key={i} className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
            <span className="text-sm font-medium text-foreground">
              {c.resource_name}
            </span>
          </div>
          <div className="text-xs text-muted-foreground ml-5">
            Requested: {c.requested} | Available: {c.available}
          </div>
          {c.conflicting_events.length > 0 && (
            <div className="ml-5 flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">
                Conflicting events:
              </span>
              {c.conflicting_events.map((ce, j) => (
                <div
                  key={j}
                  className="text-xs text-muted-foreground flex items-center gap-2"
                >
                  <span className="text-foreground">{ce.event_title}</span>
                  <span>
                    {format(new Date(ce.start_time), "MMM d h:mm a")} -{" "}
                    {format(new Date(ce.end_time), "h:mm a")}
                  </span>
                  <span>(x{ce.allocated_quantity})</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
