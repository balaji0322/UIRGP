import { Badge } from "@/components/ui/badge"
import { EventState, STATE_LABELS } from "@/lib/data/types"
import { cn } from "@/lib/utils"

const stateStyles: Record<EventState, string> = {
  [EventState.DRAFT]: "bg-muted text-muted-foreground border-muted",
  [EventState.HOD_PENDING]:
    "bg-warning/15 text-warning border-warning/30",
  [EventState.DEAN_PENDING]:
    "bg-warning/15 text-warning border-warning/30",
  [EventState.HEAD_PENDING]:
    "bg-chart-2/15 text-chart-2 border-chart-2/30",
  [EventState.APPROVED]:
    "bg-success/15 text-success border-success/30",
  [EventState.RUNNING]:
    "bg-primary/15 text-primary border-primary/30",
  [EventState.COMPLETED]:
    "bg-success/15 text-success border-success/30",
  [EventState.CLOSED]: "bg-muted text-muted-foreground border-muted",
  [EventState.REJECTED]:
    "bg-destructive/15 text-destructive border-destructive/30",
}

export function StateBadge({
  state,
  className,
}: {
  state: EventState
  className?: string
}) {
  return (
    <Badge
      variant="outline"
      className={cn("text-xs font-medium", stateStyles[state], className)}
    >
      {STATE_LABELS[state]}
    </Badge>
  )
}
