"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { useStore } from "@/lib/store"
import { type Event } from "@/lib/data/types"
import { StateBadge } from "@/components/state-badge"
import { ConflictDisplay } from "@/components/conflict-display"
import { type ConflictResponse } from "@/lib/data/types"
import { toast } from "sonner"
import { format } from "date-fns"
import { Check, X, AlertTriangle } from "lucide-react"

export function ApprovalPanel({
  event,
  open,
  onOpenChange,
}: {
  event: Event
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { approveEvent, rejectEvent, resources } = useStore()
  const [rejectionReason, setRejectionReason] = useState("")
  const [showRejectForm, setShowRejectForm] = useState(false)
  const [conflicts, setConflicts] = useState<ConflictResponse | null>(null)

  const handleApprove = () => {
    const result = approveEvent(event._id)
    if (result.success) {
      toast.success(`"${event.title}" has been approved.`)
      onOpenChange(false)
      setConflicts(null)
    } else if (result.conflicts) {
      setConflicts(result.conflicts)
    }
  }

  const handleReject = () => {
    if (!rejectionReason.trim()) {
      toast.error("Please provide a reason for rejection.")
      return
    }
    const result = rejectEvent(event._id, rejectionReason)
    if (result) {
      toast.success(`"${event.title}" has been rejected.`)
      onOpenChange(false)
      setRejectionReason("")
      setShowRejectForm(false)
    }
  }

  const resourceNames = event.requested_resources
    .map((rr) => {
      const res = resources.find((r) => r._id === rr.resource_id)
      return res ? `${res.name} (x${rr.requested_quantity})` : "Unknown"
    })
    .join(", ")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border text-foreground max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-foreground">Event Approval</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Review the event details and approve or reject.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          <div className="flex items-start justify-between">
            <h3 className="font-semibold text-foreground">{event.title}</h3>
            <StateBadge state={event.state} />
          </div>

          <p className="text-sm text-muted-foreground">{event.description}</p>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground">Department</span>
              <p className="text-foreground">{event.department}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Participants</span>
              <p className="text-foreground">{event.participants}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Start</span>
              <p className="text-foreground">
                {format(new Date(event.start_time), "MMM d, yyyy h:mm a")}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">End</span>
              <p className="text-foreground">
                {format(new Date(event.end_time), "MMM d, yyyy h:mm a")}
              </p>
            </div>
          </div>

          <div>
            <span className="text-sm text-muted-foreground">
              Requested Resources
            </span>
            <p className="text-sm text-foreground">{resourceNames}</p>
          </div>

          {event.approval_history.length > 0 && (
            <div>
              <span className="text-sm text-muted-foreground">
                Approval History
              </span>
              <div className="flex flex-col gap-1 mt-1">
                {event.approval_history.map((a, i) => (
                  <div
                    key={i}
                    className="text-xs flex items-center gap-2 text-muted-foreground"
                  >
                    {a.action === "APPROVED" ? (
                      <Check className="h-3 w-3 text-success" />
                    ) : (
                      <X className="h-3 w-3 text-destructive" />
                    )}
                    <span className="text-foreground">{a.approver_name}</span>
                    <span>
                      {a.action.toLowerCase()} on{" "}
                      {format(new Date(a.timestamp), "MMM d")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {conflicts && conflicts.status === "CONFLICT" && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-4 w-4" />
                <span className="text-sm font-medium">
                  Resource Conflicts Detected
                </span>
              </div>
              <ConflictDisplay conflicts={conflicts} />
            </div>
          )}

          {showRejectForm && (
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-foreground">
                Rejection Reason
              </label>
              <Textarea
                placeholder="Please provide a reason for rejection..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="bg-secondary border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          {showRejectForm ? (
            <>
              <Button
                variant="outline"
                onClick={() => setShowRejectForm(false)}
                className="border-border text-foreground"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleReject}
              >
                Confirm Reject
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={() => setShowRejectForm(true)}
                className="border-destructive/50 text-destructive hover:bg-destructive/10"
              >
                <X className="h-4 w-4 mr-1" />
                Reject
              </Button>
              <Button onClick={handleApprove}>
                <Check className="h-4 w-4 mr-1" />
                Approve
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
