"use client"

import { useState } from "react"
import { useStore } from "@/lib/store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { EventCard } from "@/components/event-card"
import { ApprovalPanel } from "@/components/approval-panel"
import { StatsCard } from "@/components/stats-card"
import { OccupancyTimeline } from "@/components/occupancy-timeline"
import { EventState, Role, type Event } from "@/lib/data/types"
import {
  CheckSquare,
  Clock,
  Calendar,
  BarChart3,
  XCircle,
  AlertTriangle,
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

export default function HODDashboard() {
  const { currentUser, events, resources } = useStore()
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)

  if (!currentUser) return null

  const departmentEvents = events.filter(
    (e) => e.department === currentUser.department
  )

  const pendingApprovals = departmentEvents.filter(
    (e) => e.state === EventState.HOD_PENDING
  )

  const approved = departmentEvents.filter(
    (e) =>
      e.state === EventState.DEAN_PENDING ||
      e.state === EventState.HEAD_PENDING ||
      e.state === EventState.APPROVED ||
      e.state === EventState.RUNNING
  )

  const completed = departmentEvents.filter(
    (e) =>
      e.state === EventState.COMPLETED || e.state === EventState.CLOSED
  )

  const rejected = departmentEvents.filter(
    (e) => e.state === EventState.REJECTED
  )

  // State distribution for pie chart
  const stateDistribution = Object.values(EventState)
    .map((state) => ({
      name: state.replace(/_/g, " "),
      value: departmentEvents.filter((e) => e.state === state).length,
    }))
    .filter((d) => d.value > 0)

  const pieColors = [
    "hsl(215, 12%, 55%)", // DRAFT - muted
    "hsl(45, 93%, 47%)",  // HOD_PENDING - warning
    "hsl(45, 93%, 47%)",  // DEAN_PENDING - warning
    "hsl(199, 89%, 48%)", // HEAD_PENDING - blue
    "hsl(142, 71%, 45%)", // APPROVED - success
    "hsl(173, 58%, 39%)", // RUNNING - primary
    "hsl(142, 71%, 45%)", // COMPLETED - success
    "hsl(215, 12%, 55%)", // CLOSED - muted
    "hsl(0, 72%, 51%)",   // REJECTED - destructive
  ]

  // Resource usage by department events
  const resourceUsage = resources
    .filter((r) => r.active_status)
    .map((r) => {
      const usedBy = departmentEvents.filter((e) =>
        e.requested_resources.some((rr) => rr.resource_id === r._id)
      ).length
      return { name: r.name.length > 15 ? r.name.slice(0, 15) + "..." : r.name, count: usedBy }
    })
    .filter((r) => r.count > 0)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">
          {currentUser.department} Department
        </h1>
        <p className="text-sm text-muted-foreground">
          Review events, manage approvals, and monitor department resource usage
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <StatsCard
          title="Total Events"
          value={departmentEvents.length}
          icon={<Calendar className="h-5 w-5" />}
        />
        <StatsCard
          title="Pending Review"
          value={pendingApprovals.length}
          icon={<Clock className="h-5 w-5" />}
        />
        <StatsCard
          title="Approved/Active"
          value={approved.length}
          icon={<CheckSquare className="h-5 w-5" />}
        />
        <StatsCard
          title="Completed"
          value={completed.length}
          icon={<BarChart3 className="h-5 w-5" />}
        />
        <StatsCard
          title="Rejected"
          value={rejected.length}
          icon={<XCircle className="h-5 w-5" />}
        />
      </div>

      {/* Pending Approvals Section */}
      {pendingApprovals.length > 0 && (
        <Card className="bg-card border-warning/30">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-warning" />
              <CardTitle className="text-sm font-semibold text-foreground">
                Pending Approvals ({pendingApprovals.length})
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
        {/* Event Distribution */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">
              Event State Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stateDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {stateDistribution.map((_, index) => (
                      <Cell
                        key={index}
                        fill={pieColors[index % pieColors.length]}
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
            <div className="flex flex-wrap gap-3 justify-center mt-2">
              {stateDistribution.map((d, i) => (
                <div key={i} className="flex items-center gap-1.5 text-xs">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: pieColors[i % pieColors.length],
                    }}
                  />
                  <span className="text-muted-foreground">
                    {d.name} ({d.value})
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Resource Usage */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">
              Department Resource Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={resourceUsage}
                  margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
                  layout="vertical"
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
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fill: "hsl(215, 12%, 55%)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={120}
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
                    dataKey="count"
                    fill="hsl(173, 58%, 39%)"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Department Events */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="bg-secondary border border-border">
          <TabsTrigger value="all" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            All ({departmentEvents.length})
          </TabsTrigger>
          <TabsTrigger value="active" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            Active ({approved.length})
          </TabsTrigger>
          <TabsTrigger value="completed" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            Completed ({completed.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {departmentEvents.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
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
