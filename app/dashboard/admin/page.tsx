"use client"

import { useState } from "react"
import { useStore } from "@/lib/store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ResourceTable } from "@/components/resource-table"
import { AuditLogTable } from "@/components/audit-log-table"
import { StatsCard } from "@/components/stats-card"
import { OccupancyTimeline } from "@/components/occupancy-timeline"
import { EventCard } from "@/components/event-card"
import { EventState, ResourceType, type Resource } from "@/lib/data/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Database,
  HardDrive,
  Settings,
  Activity,
  AlertCircle,
  Plus,
  Users,
  Calendar,
  Wrench,
} from "lucide-react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { toast } from "sonner"

export default function AdminDashboard() {
  const {
    events,
    resources,
    allocations,
    auditLogs,
    users,
    addResource,
    toggleResourceMaintenance,
  } = useStore()

  const [showAddResource, setShowAddResource] = useState(false)
  const [newResource, setNewResource] = useState({
    name: "",
    type: ResourceType.AUDITORIUM,
    total_capacity: 100,
    location: "",
    department: "",
  })

  const activeResources = resources.filter((r) => r.active_status)
  const maintenanceResources = resources.filter((r) => !r.active_status)

  const activeEvents = events.filter(
    (e) =>
      e.state === EventState.APPROVED || e.state === EventState.RUNNING
  )

  const totalAllocations = allocations.length

  // Resource type distribution
  const typeDistribution = Object.values(ResourceType).map((type) => ({
    name: type.replace(/_/g, " "),
    count: resources.filter((r) => r.type === type).length,
    active: resources.filter((r) => r.type === type && r.active_status).length,
  }))

  // Utilization per resource
  const utilizationData = resources.map((r) => {
    const activeAllocs = allocations.filter((a) => a.resource_id === r._id)
    const used = activeAllocs.reduce((s, a) => s + a.allocated_quantity, 0)
    return {
      name: r.name.length > 12 ? r.name.substring(0, 12) + "..." : r.name,
      utilization:
        r.total_capacity > 0 ? Math.round((used / r.total_capacity) * 100) : 0,
      status: r.active_status ? "Active" : "Maintenance",
    }
  })

  const handleAddResource = () => {
    if (!newResource.name || !newResource.location) {
      toast.error("Please fill in all required fields.")
      return
    }
    addResource({
      name: newResource.name,
      type: newResource.type,
      total_capacity: newResource.total_capacity,
      active_status: true,
      location: newResource.location,
      department: newResource.department || undefined,
    })
    setShowAddResource(false)
    setNewResource({
      name: "",
      type: ResourceType.AUDITORIUM,
      total_capacity: 100,
      location: "",
      department: "",
    })
    toast.success("Resource added successfully.")
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            System Administration
          </h1>
          <p className="text-sm text-muted-foreground">
            Resource management, maintenance scheduling, system health, and audit
            trails
          </p>
        </div>
        <Button
          className="bg-primary text-primary-foreground"
          onClick={() => setShowAddResource(true)}
        >
          <Plus className="h-4 w-4 mr-1" />
          Add Resource
        </Button>
      </div>

      {/* System Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <StatsCard
          title="Total Resources"
          value={resources.length}
          icon={<HardDrive className="h-5 w-5" />}
        />
        <StatsCard
          title="Active Resources"
          value={activeResources.length}
          icon={<Activity className="h-5 w-5" />}
        />
        <StatsCard
          title="Under Maintenance"
          value={maintenanceResources.length}
          icon={<Wrench className="h-5 w-5" />}
        />
        <StatsCard
          title="Active Allocations"
          value={totalAllocations}
          icon={<Calendar className="h-5 w-5" />}
        />
        <StatsCard
          title="System Users"
          value={users.length}
          icon={<Users className="h-5 w-5" />}
        />
      </div>

      {/* Maintenance Alerts */}
      {maintenanceResources.length > 0 && (
        <Card className="bg-card border-warning/30">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-warning" />
              <CardTitle className="text-sm font-semibold text-foreground">
                Resources Under Maintenance
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {maintenanceResources.map((r) => (
                <div
                  key={r._id}
                  className="flex items-center gap-3 rounded-lg border border-warning/20 bg-warning/5 px-4 py-2"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {r.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {r.location}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-border text-foreground ml-2"
                    onClick={() => toggleResourceMaintenance(r._id)}
                  >
                    Reactivate
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Resource Type Distribution */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">
              Resource Types
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={typeDistribution}
                  margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(220, 12%, 18%)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "hsl(215, 12%, 55%)", fontSize: 9 }}
                    axisLine={{ stroke: "hsl(220, 12%, 18%)" }}
                    tickLine={false}
                    angle={-20}
                    textAnchor="end"
                    height={50}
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
                    dataKey="count"
                    fill="hsl(173, 58%, 39%)"
                    radius={[4, 4, 0, 0]}
                    name="Total"
                  />
                  <Bar
                    dataKey="active"
                    fill="hsl(142, 71%, 45%)"
                    radius={[4, 4, 0, 0]}
                    name="Active"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Utilization Chart */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-foreground">
              Resource Utilization (%)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={utilizationData}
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
                    fill="hsl(199, 89%, 48%)"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="resources" className="w-full">
        <TabsList className="bg-secondary border border-border">
          <TabsTrigger value="resources" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            <HardDrive className="h-3.5 w-3.5 mr-1" />
            Resources
          </TabsTrigger>
          <TabsTrigger value="occupancy" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            <Settings className="h-3.5 w-3.5 mr-1" />
            Occupancy
          </TabsTrigger>
          <TabsTrigger value="events" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            <Calendar className="h-3.5 w-3.5 mr-1" />
            Active Events
          </TabsTrigger>
          <TabsTrigger value="audit" className="data-[state=active]:bg-card data-[state=active]:text-foreground text-muted-foreground">
            <Database className="h-3.5 w-3.5 mr-1" />
            Audit Trail
          </TabsTrigger>
        </TabsList>

        <TabsContent value="resources" className="mt-4">
          <ResourceTable />
        </TabsContent>

        <TabsContent value="occupancy" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-foreground">
                Real-time Occupancy Timeline
              </CardTitle>
            </CardHeader>
            <CardContent>
              <OccupancyTimeline />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="events" className="mt-4">
          {activeEvents.length === 0 ? (
            <Card className="bg-card border-border">
              <CardContent className="py-8 text-center">
                <p className="text-sm text-muted-foreground">
                  No active events currently running
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {activeEvents.map((event) => (
                <EventCard key={event._id} event={event} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="audit" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm font-semibold text-foreground">
                  System Audit Trail
                </CardTitle>
                <Badge variant="outline" className="ml-auto text-xs border-border text-muted-foreground">
                  {auditLogs.length} entries
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <AuditLogTable logs={auditLogs} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Resource Dialog */}
      <Dialog open={showAddResource} onOpenChange={setShowAddResource}>
        <DialogContent className="bg-card border-border text-foreground">
          <DialogHeader>
            <DialogTitle className="text-foreground">Add New Resource</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label className="text-muted-foreground text-sm">Resource Name</Label>
              <Input
                placeholder="e.g., Main Auditorium"
                className="bg-secondary border-border text-foreground"
                value={newResource.name}
                onChange={(e) =>
                  setNewResource({ ...newResource, name: e.target.value })
                }
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-muted-foreground text-sm">Type</Label>
              <Select
                value={newResource.type}
                onValueChange={(v) =>
                  setNewResource({
                    ...newResource,
                    type: v as ResourceType,
                  })
                }
              >
                <SelectTrigger className="bg-secondary border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  {Object.values(ResourceType).map((t) => (
                    <SelectItem key={t} value={t} className="text-foreground">
                      {t.replace(/_/g, " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-muted-foreground text-sm">Total Capacity</Label>
              <Input
                type="number"
                className="bg-secondary border-border text-foreground"
                value={newResource.total_capacity}
                onChange={(e) =>
                  setNewResource({
                    ...newResource,
                    total_capacity: parseInt(e.target.value) || 0,
                  })
                }
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-muted-foreground text-sm">Location</Label>
              <Input
                placeholder="e.g., Block A, Ground Floor"
                className="bg-secondary border-border text-foreground"
                value={newResource.location}
                onChange={(e) =>
                  setNewResource({ ...newResource, location: e.target.value })
                }
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-muted-foreground text-sm">
                Department (optional)
              </Label>
              <Input
                placeholder="e.g., Computer Science"
                className="bg-secondary border-border text-foreground"
                value={newResource.department}
                onChange={(e) =>
                  setNewResource({
                    ...newResource,
                    department: e.target.value,
                  })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="border-border text-foreground"
              onClick={() => setShowAddResource(false)}
            >
              Cancel
            </Button>
            <Button
              className="bg-primary text-primary-foreground"
              onClick={handleAddResource}
            >
              Add Resource
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
