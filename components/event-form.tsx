"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { useStore } from "@/lib/store"
import { toast } from "sonner"
import { Plus } from "lucide-react"

export function EventForm({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { createEvent, currentUser, resources } = useStore()

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [startDate, setStartDate] = useState("")
  const [startTime, setStartTime] = useState("09:00")
  const [endDate, setEndDate] = useState("")
  const [endTime, setEndTime] = useState("17:00")
  const [participants, setParticipants] = useState("")
  const [selectedResources, setSelectedResources] = useState<
    Record<string, number>
  >({})

  const activeResources = resources.filter((r) => r.active_status)

  const handleSubmit = () => {
    if (!currentUser) return
    if (!title.trim() || !startDate || !endDate) {
      toast.error("Please fill in all required fields.")
      return
    }

    const startISO = new Date(`${startDate}T${startTime}`).toISOString()
    const endISO = new Date(`${endDate}T${endTime}`).toISOString()

    if (new Date(endISO) <= new Date(startISO)) {
      toast.error("End time must be after start time.")
      return
    }

    const requested_resources = Object.entries(selectedResources)
      .filter(([, qty]) => qty > 0)
      .map(([resource_id, requested_quantity]) => ({
        resource_id,
        requested_quantity,
      }))

    if (requested_resources.length === 0) {
      toast.error("Please select at least one resource.")
      return
    }

    createEvent({
      title: title.trim(),
      description: description.trim(),
      coordinator_id: currentUser._id,
      department: currentUser.department,
      school: currentUser.school,
      start_time: startISO,
      end_time: endISO,
      participants: parseInt(participants) || 0,
      requested_resources,
      rejection_reason: undefined,
    })

    toast.success(`Event "${title}" created successfully.`)
    resetForm()
    onOpenChange(false)
  }

  const resetForm = () => {
    setTitle("")
    setDescription("")
    setStartDate("")
    setStartTime("09:00")
    setEndDate("")
    setEndTime("17:00")
    setParticipants("")
    setSelectedResources({})
  }

  const toggleResource = (resourceId: string, checked: boolean) => {
    setSelectedResources((prev) => {
      if (checked) {
        return { ...prev, [resourceId]: 1 }
      }
      const next = { ...prev }
      delete next[resourceId]
      return next
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border text-foreground max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-foreground">Create New Event</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Fill in the event details. The event will be created as a draft.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-1.5">
            <Label className="text-foreground">
              Title <span className="text-destructive">*</span>
            </Label>
            <Input
              placeholder="Event title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-secondary border-border text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-foreground">Description</Label>
            <Textarea
              placeholder="Event description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-secondary border-border text-foreground placeholder:text-muted-foreground"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label className="text-foreground">
                Start Date <span className="text-destructive">*</span>
              </Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-secondary border-border text-foreground"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-foreground">Start Time</Label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="bg-secondary border-border text-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label className="text-foreground">
                End Date <span className="text-destructive">*</span>
              </Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-secondary border-border text-foreground"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-foreground">End Time</Label>
              <Input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="bg-secondary border-border text-foreground"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-foreground">Expected Participants</Label>
            <Input
              type="number"
              placeholder="Number of participants"
              value={participants}
              onChange={(e) => setParticipants(e.target.value)}
              className="bg-secondary border-border text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label className="text-foreground">
              Resources <span className="text-destructive">*</span>
            </Label>
            <div className="flex flex-col gap-2 rounded-lg border border-border p-3 bg-secondary/50 max-h-[200px] overflow-y-auto">
              {activeResources.map((resource) => (
                <div
                  key={resource._id}
                  className="flex items-center gap-3"
                >
                  <Checkbox
                    id={resource._id}
                    checked={resource._id in selectedResources}
                    onCheckedChange={(checked) =>
                      toggleResource(resource._id, !!checked)
                    }
                  />
                  <label
                    htmlFor={resource._id}
                    className="flex-1 text-sm text-foreground cursor-pointer"
                  >
                    {resource.name}
                    <span className="text-muted-foreground ml-2">
                      (Cap: {resource.total_capacity})
                    </span>
                  </label>
                  {resource._id in selectedResources && (
                    <Input
                      type="number"
                      min={1}
                      max={resource.total_capacity}
                      value={selectedResources[resource._id]}
                      onChange={(e) =>
                        setSelectedResources((prev) => ({
                          ...prev,
                          [resource._id]: parseInt(e.target.value) || 1,
                        }))
                      }
                      className="w-20 h-8 bg-secondary border-border text-foreground text-sm"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-border text-foreground"
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit}>
            <Plus className="h-4 w-4 mr-1" />
            Create Event
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
