"use client"

import { useState, useMemo } from "react"
import { useStore } from "@/lib/store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { EventCard } from "@/components/event-card"
import { ApprovalPanel } from "@/components/approval-panel"
import { ConflictDisplay } from "@/components/conflict-display"
import { StatsCard } from "@/components/stats-card"
import { OccupancyTimeline } from "@/components/occupancy-timeline"
import { EventState, type Event, type ConflictResponse } from "@/lib/data/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Calendar,
  CheckSquare,
  BarChart3,
  AlertTriangle,
  ShieldCheck,
  Search as SearchIcon,
  Building2,
  TrendingUp,
  Clock,
} from "lucide-react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { format } from "date-fns"

export default function HeadDashboard() {
  const { currentUser, events, resources, allocations, checkConflicts } =
    useStore()
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [conflictResults, setConflictResults] = useState<
    Map<string, ConflictResponse>
  >(new Map())

  if (!currentUser) return null

  const pendingApprovals = events.filter(
    (e) => e.state === EventState.HEAD_PENDING
  )

  const allPending = events.filter(
    (e) =>
      e.state === EventState.HOD_PENDING ||
      e.state === EventState.DEAN_PENDING ||
      e.state === EventState.HEAD_PENDING
  )

  const approved = events.filter(
    (e) =>
      e.state === EventState.APPROVED || e.state === EventState.RUNNING
  )

  const completed = events.filter(
    (e) =>
      e.state === EventState.COMPLETED || e.state === EventState.CLOSED
  )

  // School-level aggregation
  const schools = useMemo(() => {
    const schoolMap = new Map<string, { total: number; pending: number; active: number }>()
    events.forEach((e) => {
      const existing = schoolMap.get(e.school) || { total: 0, pending: 0, active: 0 }
      existing.total++
      if (
        e.state === EventState.HOD_PENDING ||
        e.state === EventState.DEAN_PENDING ||
        e.state === EventState.HEAD_PENDING
      )
        existing.pending++
      if (e.state === EventState.APPROVED || e.state === EventState.RUNNING)
        existing.active++
      schoolMap.set(e.school, existing)
    })
    return Array.from(schoolMap.entries()).map(([name, data]) => ({
      name: name.replace("School of ", "S. "),
      fullName: name,
      ...data,
    }))
  }, [events])

  // State distribution for pie chart
  const stateDistribution = useMemo(() => {
    const counts: Record<string, number> = {}
    events.forEach((e) => {
      counts[e.state] = (counts[e.state] || 0) + 1
    })
    return Object.entries(counts).map(([state, count]) => ({
      name: state.replace(/_/g, " "),
      value: count,
    }))
  }, [events])

  const PIE_COLORS = [
    "hsl(173, 58%, 39%)",
    "hsl(199, 89%, 48%)",
    "hsl(45, 93%, 47%)",
    "hsl(142, 71%, 45%)",
    "hsl(0, 72%, 51%)",
    "hsl(220, 12%, 40%)",
    "hsl(280, 65%, 60%)",
    "hsl(30, 80%, 55%)",
    "hsl(340, 75%, 55%)",
  ]

  // Resource utilization
  const resourceUtilization = useMemo(() => {
    return resources.map((r) => {
      const activeAllocations = allocations.filter(
        (a) => a.resource_id === r._id
      )
      const usedCapacity = activeAllocations.reduce(
        (sum, a) => sum + a.allocated_quantity,
        0
      )
      return {
        name: r.name.length > 15 ? r.name.substring(0, 15) + "..." : r.name,
        fullName: r.name,
        used: usedCapacity,
        total: r.total_capacity,
        utilization:
          r.total_capacity > 0
            ? Math.round((usedCapacity / r.total_capacity) * 100)
            : 0,
      }
    })
  }, [resources, allocations])

  const handleCheckConflict = (eventId: string) => {
    const result = checkConflicts(eventId)
    setConflictResults(new Map(conflictResults.set(eventId, result)))
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">
          Institutional Overview
        </h1>
        <p className="text-sm text-muted-foreground">
          Final approval authority, institution-wide governance, and strategic resource oversight
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <StatsCard
          title="Total Events"
          value={events.length}
          icon={<Calendar className="h-5 w-5" />}
        />
        <StatsCard
          title="Final Approvals"
          value={pendingApprovals.length}
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        <StatsCard
          title="All Pending"
          value={allPending.length}
          icon={<Clock className="h-5 w-5" />}
        />
        <StatsCard
          title="Active"
          value={approved.length}
          icon={<TrendingUp className="h-5 w-5" />}
        />
        <StatsCard
          title="Resources"
          value={resources.length}
          icon={<Building2 className="h-5 w-5" />}
        />
      </div>

      {/* Final Approval Queue */}
      {pendingApprovals.length > 0 && (
        <Card className="bg-card border-destructive/30">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-destructive" />
              <CardTitle className="text-sm font-semibold text-foreground">
                Awaiting Final Approval ({pendingApprovals.length})
              </CardTitle>
              <Badge variant="outline" className="ml-auto border-destructive/50 text-destructive text-xs">
                Requires Your Action
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4">
              {pendingApprovals.map((event) => {
                const conflict = conflictResults.get(event._id)
                return (
                  <div
                    key={event._id}
                    className="rounded-lg border border-border bg-secondary/30 p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-foreground">
                          {event.title}
                        </h4>
                        <p className="text-xs text-muted-foreground mt-1">
                          {event.department} | {event.school}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(event.start_time), "MMM d, h:mm a")} -{" "}
                          {format(new Date(event.end_time), "MMM d, h:mm a")}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Participants: {event.participants} | Resources:{" "}
                          {event.requested_resources.length}
                        </p>
                        {/* Show approval chain progress */}
                        <div className="flex items-center gap-1 mt-2">
                          {event.approval_history.map((ah, i) => (
                            <Badge
                              key={i}
                              variant="outline"
                              className="text-[10px] border-success/40 text-success"
                            >
                              {ah.role.replace("_", " ")} OK
                            </Badge>
                          ))}
                          <Badge
                            variant="outline"
                            className="text-[10px] border-warning/40 text-warning"
                          >
                            HEAD PENDING
                          </Badge>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-border text-foreground"
                          onClick={() => handleCheckConflict(event._id)}
                        >
                          <SearchIcon className="h-3.5 w-3.5 mr-1" />
                          Check
                        </Button>
                        <Button
                          size="sm"
                          className="bg-primary text-primary-foreground"
                          onClick={() => setSelectedEvent(event)}
                        >
                          Review
                        </Button>
                      </div>
                    </div>
                    {conflict && (
                      <div className="mt-1">
                        {conflict.status === "CLEAR" ? (
                          <div className="flex items-center gap-2 text-sm text-success">
                            <CheckSquare className="h-4 w-4" />
                            No conflicts detected - all resources available
                          </div>
                        ) : (
                          <ConflictDisplay conflicts={conflict} />
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* School-level Bar Chart */}
        <Card className="bg-card border-border lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">
              Events by School
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={schools}
                  margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(220, 12%, 18%)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "hsl(215, 12%, 55%)", fontSize: 11 }}
                    axisLine={{ stroke: "hsl(220, 12%, 18%)" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "hsl(215, 12%, 55%)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(220, 13%, 11%)",
                      border: "1px solid hsl(220, 12%, 18%)",
                      borderRadius: "8px",
                      color: "hsl(210, 20%, 95%)",
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="total"
                    fill="hsl(173, 58%, 39%)"
                    radius={[4, 4, 0, 0]}
                    name="Total"
                  />
                  <Bar
                    dataKey="pending"
                    fill="hsl(45, 93%, 47%)"
                    radius={[4, 4, 0, 0]}
                    name="Pending"
                  />
                  <Bar
                    dataKey="active"
                    fill="hsl(199, 89%, 48%)"
                    radius={[4, 4, 0, 0]}
                    name="Active"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* State Distribution Pie Chart */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">
              Event State Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stateDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={2}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {stateDistribution.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(220, 13%, 11%)",
                      border: "1px solid hsl(220, 12%, 18%)",
                      borderRadius: "8px",
                      color: "hsl(210, 20%, 95%)",
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {stateDistribution.map((entry, i) => (
                <div key={entry.name} className="flex items-center gap-1.5">
                  <div
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: PIE_COLORS[i % PIE_COLORS.length],
                    }}
                  />
                  <span className="text-[10px] text-muted-foreground">
                    {entry.name} ({entry.value})
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Resource Utilization + Occupancy */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">
              Resource Capacity Utilization
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={resourceUtilization}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(220, 12%, 18%)"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fill: "hsl(215, 12%, 55%)", fontSize: 11 }}
                    axisLine={{ stroke: "hsl(220, 12%, 18%)" }}
                    tickLine={false}
                    domain={[0, 100]}
                    unit="%"
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    tick={{ fill: "hsl(215, 12%, 55%)", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    width={100}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(220, 13%, 11%)",
                      border: "1px solid hsl(220, 12%, 18%)",
                      borderRadius: "8px",
                      color: "hsl(210, 20%, 95%)",
                      fontSize: 12,
                    }}
                    formatter={(value: number) => [`${value}%`, "Utilization"]}
                  />
                  <Bar
                    dataKey="utilization"
                    fill="hsl(173, 58%, 39%)"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">
              Occupancy Timeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            <OccupancyTimeline />
          </CardContent>
        </Card>
      </div>

      {/* All Institution Events */}
      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="bg-secondary border border-border">
          <TabsTrigger value="pending" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            Pending ({allPending.length})
          </TabsTrigger>
          <TabsTrigger value="active" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            Active ({approved.length})
          </TabsTrigger>
          <TabsTrigger value="completed" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            Completed ({completed.length})
          </TabsTrigger>
          <TabsTrigger value="all" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            All ({events.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-4">
          {allPending.length === 0 ? (
            <Card className="bg-card border-border">
              <CardContent className="py-8 text-center">
                <p className="text-sm text-muted-foreground">
                  No events pending approval
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {allPending.map((event) => (
                <EventCard
                  key={event._id}
                  event={event}
                  onClick={() => {
                    if (event.state === EventState.HEAD_PENDING)
                      setSelectedEvent(event)
                  }}
                />
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="active" className="mt-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {approved.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        </TabsContent>
        <TabsContent value="completed" className="mt-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {completed.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        </TabsContent>
        <TabsContent value="all" className="mt-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Approval Dialog */}
      {selectedEvent && (
        <ApprovalPanel
          event={selectedEvent}
          open={!!selectedEvent}
          onOpenChange={(open) => {
            if (!open) setSelectedEvent(null)
          }}
        />
      )}
    </div>
  )
}
