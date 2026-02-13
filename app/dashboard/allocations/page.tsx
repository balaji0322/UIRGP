"use client"

import { useStore } from "@/lib/store"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { format } from "date-fns"

export default function AllocationsPage() {
  const { allocations, resources, events } = useStore()

  const enriched = allocations.map((a) => {
    const resource = resources.find((r) => r._id === a.resource_id)
    const event = events.find((e) => e._id === a.event_id)
    return { ...a, resourceName: resource?.name || "Unknown", eventTitle: event?.title || "Unknown" }
  })

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Active Allocations</h1>
        <p className="text-sm text-muted-foreground">
          All currently allocated resources across the institution
        </p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-foreground">
            {enriched.length} Active Allocation{enriched.length !== 1 ? "s" : ""}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {enriched.length === 0 ? (
            <div className="flex items-center justify-center py-8">
              <p className="text-sm text-muted-foreground">No active allocations</p>
            </div>
          ) : (
            <div className="rounded-lg border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="text-muted-foreground">Resource</TableHead>
                    <TableHead className="text-muted-foreground">Event</TableHead>
                    <TableHead className="text-muted-foreground">Quantity</TableHead>
                    <TableHead className="text-muted-foreground">Start</TableHead>
                    <TableHead className="text-muted-foreground">End</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enriched.map((a) => (
                    <TableRow key={a._id} className="border-border">
                      <TableCell className="font-medium text-foreground">{a.resourceName}</TableCell>
                      <TableCell className="text-foreground">{a.eventTitle}</TableCell>
                      <TableCell className="text-foreground">{a.allocated_quantity}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(a.start_time), "MMM d, h:mm a")}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(a.end_time), "MMM d, h:mm a")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
