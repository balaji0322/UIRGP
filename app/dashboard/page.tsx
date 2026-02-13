"use client"

import { useStore } from "@/lib/store"
import { StatsCard } from "@/components/stats-card"
import { EventCard } from "@/components/event-card"
import { OccupancyTimeline } from "@/components/occupancy-timeline"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { EventState, Role } from "@/lib/data/types"
import {
  Calendar,
  CheckSquare,
  AlertTriangle,
  BarChart3,
  Server,
  Clock,
} from "lucide-react"

export default function DashboardOverview() {
  const { events, resources, allocations, currentUser } = useStore()

  if (!currentUser) return null

  const totalEvents = events.length
  const pendingEvents = events.filter(
    (e) =>
      e.state === EventState.HOD_PENDING ||
      e.state === EventState.DEAN_PENDING ||
      e.state === EventState.HEAD_PENDING
  ).length
  const runningEvents = events.filter(
    (e) => e.state === EventState.RUNNING
  ).length
  const activeResources = resources.filter((r) => r.active_status).length
  const totalAllocations = allocations.length
  const rejectedEvents = events.filter(
    (e) => e.state === EventState.REJECTED
  ).length

  const recentEvents = [...events]
    .sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    )
    .slice(0, 5)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">
          Welcome, {currentUser.name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Platform overview and recent activity
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatsCard
          title="Total Events"
          value={totalEvents}
          icon={<Calendar className="h-5 w-5" />}
        />
        <StatsCard
          title="Pending"
          value={pendingEvents}
          icon={<Clock className="h-5 w-5" />}
        />
        <StatsCard
          title="Running"
          value={runningEvents}
          icon={<CheckSquare className="h-5 w-5" />}
        />
        <StatsCard
          title="Active Resources"
          value={activeResources}
          icon={<Server className="h-5 w-5" />}
        />
        <StatsCard
          title="Allocations"
          value={totalAllocations}
          icon={<BarChart3 className="h-5 w-5" />}
        />
        <StatsCard
          title="Rejected"
          value={rejectedEvents}
          icon={<AlertTriangle className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">
              Resource Utilization (14 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <OccupancyTimeline />
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {recentEvents.map((event) => (
              <EventCard key={event._id} event={event} compact />
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
