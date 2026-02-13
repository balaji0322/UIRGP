"use client"

import { useState } from "react"
import { useStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { EventCard } from "@/components/event-card"
import { EventForm } from "@/components/event-form"
import { StatsCard } from "@/components/stats-card"
import { AuditLogTable } from "@/components/audit-log-table"
import { StateBadge } from "@/components/state-badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { EventState } from "@/lib/data/types"
import { useStore as useZustand } from "@/lib/store"
import { toast } from "sonner"
import { format } from "date-fns"
import {
  Plus,
  Calendar,
  Clock,
  CheckSquare,
  XCircle,
  Play,
  Square,
  Send,
  RotateCcw,
  FileText,
} from "lucide-react"
import type { Event } from "@/lib/data/types"

export default function CoordinatorDashboard() {
  const {
    currentUser,
    events,
    resources,
    allocations,
    auditLogs,
    submitForApproval,
    startEvent,
    completeEvent,
    closeEvent,
    resubmitEvent,
    getAuditLogsByEvent,
  } = useStore()

  const [createOpen, setCreateOpen] = useState(false)
  const [detailEvent, setDetailEvent] = useState<Event | null>(null)

  if (!currentUser) return null

  const myEvents = events.filter(
    (e) => e.coordinator_id === currentUser._id
  )

  const drafts = myEvents.filter((e) => e.state === EventState.DRAFT)
  const pending = myEvents.filter(
    (e) =>
      e.state === EventState.HOD_PENDING ||
      e.state === EventState.DEAN_PENDING ||
      e.state === EventState.HEAD_PENDING
  )
  const approved = myEvents.filter((e) => e.state === EventState.APPROVED)
  const running = myEvents.filter((e) => e.state === EventState.RUNNING)
  const completed = myEvents.filter(
    (e) =>
      e.state === EventState.COMPLETED || e.state === EventState.CLOSED
  )
  const rejected = myEvents.filter((e) => e.state === EventState.REJECTED)

  const handleSubmit = (eventId: string) => {
    const result = submitForApproval(eventId)
    if (result) toast.success("Event submitted for HOD review.")
    else toast.error("Failed to submit event.")
  }

  const handleStart = (eventId: string) => {
    const result = startEvent(eventId)
    if (result) toast.success("Event started successfully.")
    else toast.error("Failed to start event.")
  }

  const handleComplete = (eventId: string) => {
    const result = completeEvent(eventId)
    if (result) toast.success("Event completed. Resources released.")
    else toast.error("Failed to complete event.")
  }

  const handleClose = (eventId: string) => {
    const result = closeEvent(eventId)
    if (result) toast.success("Event closed.")
    else toast.error("Failed to close event.")
  }

  const handleResubmit = (eventId: string) => {
    const result = resubmitEvent(eventId)
    if (result) toast.success("Event moved back to draft.")
    else toast.error("Failed to resubmit event.")
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">My Events</h1>
          <p className="text-sm text-muted-foreground">
            Create and manage your events through the approval lifecycle
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-1" />
          New Event
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        <StatsCard
          title="Drafts"
          value={drafts.length}
          icon={<FileText className="h-5 w-5" />}
        />
        <StatsCard
          title="Pending"
          value={pending.length}
          icon={<Clock className="h-5 w-5" />}
        />
        <StatsCard
          title="Approved"
          value={approved.length}
          icon={<CheckSquare className="h-5 w-5" />}
        />
        <StatsCard
          title="Running"
          value={running.length}
          icon={<Play className="h-5 w-5" />}
        />
        <StatsCard
          title="Completed"
          value={completed.length}
          icon={<Calendar className="h-5 w-5" />}
        />
        <StatsCard
          title="Rejected"
          value={rejected.length}
          icon={<XCircle className="h-5 w-5" />}
        />
      </div>

      <Tabs defaultValue="all" className="w-full">
        <TabsList className="bg-secondary border border-border">
          <TabsTrigger value="all" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            All ({myEvents.length})
          </TabsTrigger>
          <TabsTrigger value="drafts" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            Drafts ({drafts.length})
          </TabsTrigger>
          <TabsTrigger value="pending" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            Pending ({pending.length})
          </TabsTrigger>
          <TabsTrigger value="active" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            Active ({approved.length + running.length})
          </TabsTrigger>
          <TabsTrigger value="rejected" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            Rejected ({rejected.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4">
          <EventList events={myEvents} onSelect={setDetailEvent} />
        </TabsContent>
        <TabsContent value="drafts" className="mt-4">
          <EventList events={drafts} onSelect={setDetailEvent} />
        </TabsContent>
        <TabsContent value="pending" className="mt-4">
          <EventList events={pending} onSelect={setDetailEvent} />
        </TabsContent>
        <TabsContent value="active" className="mt-4">
          <EventList
            events={[...approved, ...running]}
            onSelect={setDetailEvent}
          />
        </TabsContent>
        <TabsContent value="rejected" className="mt-4">
          <EventList events={rejected} onSelect={setDetailEvent} />
        </TabsContent>
      </Tabs>

      <EventForm open={createOpen} onOpenChange={setCreateOpen} />

      {/* Event Detail Dialog */}
      {detailEvent && (
        <EventDetailDialog
          event={detailEvent}
          open={!!detailEvent}
          onOpenChange={(open) => {
            if (!open) setDetailEvent(null)
          }}
          onSubmit={handleSubmit}
          onStart={handleStart}
          onComplete={handleComplete}
          onClose={handleClose}
          onResubmit={handleResubmit}
        />
      )}
    </div>
  )
}

function EventList({
  events,
  onSelect,
}: {
  events: Event[]
  onSelect: (event: Event) => void
}) {
  if (events.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-border bg-card py-12">
        <p className="text-sm text-muted-foreground">No events found</p>
      </div>
    )
  }

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {events.map((event) => (
        <EventCard
          key={event._id}
          event={event}
          onClick={() => onSelect(event)}
        />
      ))}
    </div>
  )
}

function EventDetailDialog({
  event,
  open,
  onOpenChange,
  onSubmit,
  onStart,
  onComplete,
  onClose,
  onResubmit,
}: {
  event: Event
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (id: string) => void
  onStart: (id: string) => void
  onComplete: (id: string) => void
  onClose: (id: string) => void
  onResubmit: (id: string) => void
}) {
  const { resources, allocations, auditLogs } = useZustand()

  const eventAllocations = allocations.filter(
    (a) => a.event_id === event._id
  )
  const eventLogs = auditLogs
    .filter((l) => l.event_id === event._id)
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )

  const resourceNames = event.requested_resources
    .map((rr) => {
      const res = resources.find((r) => r._id === rr.resource_id)
      return res ? `${res.name} (x${rr.requested_quantity})` : "Unknown"
    })
    .join(", ")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border text-foreground max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-foreground">{event.title}</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Event details and lifecycle management
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5 py-2">
          {/* State & Description */}
          <div className="flex items-center gap-3">
            <StateBadge state={event.state} />
            {event.rejection_reason && (
              <span className="text-xs text-destructive">
                Reason: {event.rejection_reason}
              </span>
            )}
          </div>

          <p className="text-sm text-muted-foreground">{event.description}</p>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground text-xs">Department</span>
              <p className="text-foreground">{event.department}</p>
            </div>
            <div>
              <span className="text-muted-foreground text-xs">Participants</span>
              <p className="text-foreground">{event.participants}</p>
            </div>
            <div>
              <span className="text-muted-foreground text-xs">Start</span>
              <p className="text-foreground">
                {format(new Date(event.start_time), "MMM d, yyyy h:mm a")}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground text-xs">End</span>
              <p className="text-foreground">
                {format(new Date(event.end_time), "MMM d, yyyy h:mm a")}
              </p>
            </div>
          </div>

          {/* Resources */}
          <div>
            <span className="text-xs text-muted-foreground">
              Requested Resources
            </span>
            <p className="text-sm text-foreground">{resourceNames}</p>
          </div>

          {/* Allocated Resources */}
          {eventAllocations.length > 0 && (
            <div>
              <span className="text-xs text-muted-foreground">
                Allocated Resources
              </span>
              <div className="mt-1 flex flex-col gap-1">
                {eventAllocations.map((a) => {
                  const res = resources.find((r) => r._id === a.resource_id)
                  return (
                    <div
                      key={a._id}
                      className="flex items-center gap-2 text-sm"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-success" />
                      <span className="text-foreground">
                        {res?.name || "Unknown"} (x{a.allocated_quantity})
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Approval History */}
          {event.approval_history.length > 0 && (
            <div>
              <span className="text-xs text-muted-foreground">
                Approval History
              </span>
              <div className="mt-1 flex flex-col gap-1.5">
                {event.approval_history.map((a, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        a.action === "APPROVED"
                          ? "bg-success"
                          : "bg-destructive"
                      }`}
                    />
                    <span className="text-foreground">{a.approver_name}</span>
                    <span>{a.action.toLowerCase()}</span>
                    <span>
                      {format(new Date(a.timestamp), "MMM d, h:mm a")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Audit Log */}
          {eventLogs.length > 0 && (
            <div>
              <span className="text-xs text-muted-foreground mb-2 block">
                Audit Trail
              </span>
              <AuditLogTable logs={eventLogs} />
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 flex-wrap">
          {event.state === EventState.DRAFT && (
            <Button
              onClick={() => {
                onSubmit(event._id)
                onOpenChange(false)
              }}
            >
              <Send className="h-4 w-4 mr-1" />
              Submit for Approval
            </Button>
          )}
          {event.state === EventState.APPROVED && (
            <Button
              onClick={() => {
                onStart(event._id)
                onOpenChange(false)
              }}
            >
              <Play className="h-4 w-4 mr-1" />
              Start Event
            </Button>
          )}
          {event.state === EventState.RUNNING && (
            <Button
              onClick={() => {
                onComplete(event._id)
                onOpenChange(false)
              }}
            >
              <Square className="h-4 w-4 mr-1" />
              Complete Event
            </Button>
          )}
          {event.state === EventState.COMPLETED && (
            <Button
              variant="outline"
              className="border-border text-foreground"
              onClick={() => {
                onClose(event._id)
                onOpenChange(false)
              }}
            >
              Close Event
            </Button>
          )}
          {event.state === EventState.REJECTED && (
            <Button
              onClick={() => {
                onResubmit(event._id)
                onOpenChange(false)
              }}
            >
              <RotateCcw className="h-4 w-4 mr-1" />
              Revise & Resubmit
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
