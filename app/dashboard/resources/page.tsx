"use client"

import { useStore } from "@/lib/store"
import { ResourceTable } from "@/components/resource-table"
import { OccupancyTimeline } from "@/components/occupancy-timeline"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { HardDrive } from "lucide-react"

export default function ResourcesPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Resources</h1>
        <p className="text-sm text-muted-foreground">
          View all institutional resources and their current status
        </p>
      </div>

      <ResourceTable />

      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm font-semibold text-foreground">
              Resource Occupancy Timeline
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <OccupancyTimeline />
        </CardContent>
      </Card>
    </div>
  )
}
