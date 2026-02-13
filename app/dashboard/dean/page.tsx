"use client"

import { useState } from "react"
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
import {
  Calendar,
  Clock,
  CheckSquare,
  BarChart3,
  AlertTriangle,
  Shield,
  Search as SearchIcon,
} from "lucide-react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { format, addDays, startOfDay } from "date-fns"

export default function DeanDashboard() {
  const { currentUser, events, resources, allocations, checkConflicts } =
    useStore()
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [conflictResults, setConflictResults] = useState<
    Map<string, ConflictResponse>
  >(new Map())

  if (!currentUser) return null

  const schoolEvents = events.filter(
    (e) => e.school === currentUser.school
  )

  const pendingApprovals = schoolEvents.filter(
    (e) => e.state === EventState.DEAN_PENDING
  )

  const headPending = schoolEvents.filter(
    (e) => e.state === EventState.HEAD_PENDING
  )

  const active = schoolEvents.filter(
    (e) =>
      e.state === EventState.APPROVED || e.state === EventState.RUNNING
  )

  const allPending = schoolEvents.filter(
    (e) =>
      e.state === EventState.HOD_PENDING ||
      e.state === EventState.DEAN_PENDING ||
      e.state === EventState.HEAD_PENDING
  )

  // Departments in this school
  const departments = [
    ...new Set(schoolEvents.map((e) => e.department)),
  ]

  // Events per department
  const deptData = departments.map((dept) => ({
    name: dept,
    events: schoolEvents.filter((e) => e.department === dept).length,
    pending: schoolEvents.filter(
      (e) =>
        e.department === dept &&
        (e.state === EventState.HOD_PENDING ||
          e.state === EventState.DEAN_PENDING ||
          e.state === EventState.HEAD_PENDING)
    ).length,
  }))

  // Events over time for area chart
  const today = startOfDay(new Date())
  const timelineData = Array.from({ length: 14 }, (_, i) => {
    const date = addDays(today, i)
    const dateEnd = addDays(date, 1)

    const dayEvents = schoolEvents.filter((e) => {
      const eStart = new Date(e.start_time)
      const eEnd = new Date(e.end_time)
      return (
        eStart < dateEnd &&
        eEnd > date &&
        (e.state === EventState.APPROVED ||
          e.state === EventState.RUNNING)
      )
    }).length

    return {
      date: format(date, "MMM d"),
      events: dayEvents,
    }
  })

  const handleCheckConflict = (eventId: string) => {
    const result = checkConflicts(eventId)
    setConflictResults(new Map(conflictResults.set(eventId, result)))
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">
          {currentUser.school}
        </h1>
        <p className="text-sm text-muted-foreground">
          School-wide event oversight, Dean-level approvals, and conflict
          resolution
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <StatsCard
          title="School Events"
          value={schoolEvents.length}
          icon={<Calendar className="h-5 w-5" />}
        />
        <StatsCard
          title="My Approvals"
          value={pendingApprovals.length}
          icon={<Clock className="h-5 w-5" />}
        />
        <StatsCard
          title="All Pending"
          value={allPending.length}
          icon={<AlertTriangle className="h-5 w-5" />}
        />
        <StatsCard
          title="Active"
          value={active.length}
          icon={<CheckSquare className="h-5 w-5" />}
        />
        <StatsCard
          title="Departments"
          value={departments.length}
          icon={<BarChart3 className="h-5 w-5" />}
        />
      </div>

      {/* Pending Approvals */}
      {pendingApprovals.length > 0 && (
        <Card className="bg-card border-warning/30">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-warning" />
              <CardTitle className="text-sm font-semibold text-foreground">
                Pending Dean Approval ({pendingApprovals.length})
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2">
              {pendingApprovals.map((event) => (
                <EventCard
                  key={event._id}
                  event={event}
                  onClick={() => setSelectedEvent(event)}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* School Event Timeline */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">
              Active Events Timeline (14 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={timelineData}
                  margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(220, 12%, 18%)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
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
                  <Area
                    type="monotone"
                    dataKey="events"
                    stroke="hsl(173, 58%, 39%)"
                    fill="hsl(173, 58%, 39%)"
                    fillOpacity={0.15}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Resource Utilization */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">
              Resource Utilization Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <OccupancyTimeline />
          </CardContent>
        </Card>
      </div>

      {/* Conflict Resolution Panel */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm font-semibold text-foreground">
              Conflict Resolution Panel
            </CardTitle>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Check for resource conflicts on events pending final approval
          </p>
        </CardHeader>
        <CardContent>
          {headPending.length === 0 && pendingApprovals.length === 0 ? (
            <div className="flex items-center justify-center py-8">
              <p className="text-sm text-muted-foreground">
                No events pending for conflict analysis
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {[...pendingApprovals, ...headPending].map((event) => {
                const conflict = conflictResults.get(event._id)
                return (
                  <div
                    key={event._id}
                    className="rounded-lg border border-border p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-medium text-foreground">
                          {event.title}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          {event.department} |{" "}
                          {format(
                            new Date(event.start_time),
                            "MMM d, h:mm a"
                          )}{" "}
                          -{" "}
                          {format(new Date(event.end_time), "MMM d, h:mm a")}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-border text-foreground"
                        onClick={() => handleCheckConflict(event._id)}
                      >
                        <SearchIcon className="h-3.5 w-3.5 mr-1" />
                        Check Conflicts
                      </Button>
                    </div>
                    {conflict && (
                      <>
                        {conflict.status === "CLEAR" ? (
                          <div className="flex items-center gap-2 text-sm text-success">
                            <CheckSquare className="h-4 w-4" />
                            No conflicts detected - resources available
                          </div>
                        ) : (
                          <ConflictDisplay conflicts={conflict} />
                        )}
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* All School Events */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="bg-secondary border border-border">
          <TabsTrigger value="all" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            All ({schoolEvents.length})
          </TabsTrigger>
          {departments.map((dept) => (
            <TabsTrigger
              key={dept}
              value={dept}
              className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground"
            >
              {dept} (
              {schoolEvents.filter((e) => e.department === dept).length})
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="all" className="mt-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {schoolEvents.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        </TabsContent>
        {departments.map((dept) => (
          <TabsContent key={dept} value={dept} className="mt-4">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {schoolEvents
                .filter((e) => e.department === dept)
                .map((event) => (
                  <EventCard key={event._id} event={event} />
                ))}
            </div>
          </TabsContent>
        ))}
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
