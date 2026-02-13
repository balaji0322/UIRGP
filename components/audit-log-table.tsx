"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { type AuditLog } from "@/lib/data/types"
import { format } from "date-fns"

const actionLabels: Record<string, { label: string; color: string }> = {
  EVENT_CREATED: { label: "Created", color: "text-chart-2" },
  SUBMITTED_FOR_APPROVAL: { label: "Submitted", color: "text-primary" },
  HOD_APPROVED: { label: "HOD Approved", color: "text-success" },
  DEAN_APPROVED: { label: "Dean Approved", color: "text-success" },
  HEAD_APPROVED: { label: "Head Approved", color: "text-success" },
  HOD_REJECTED: { label: "HOD Rejected", color: "text-destructive" },
  DEAN_REJECTED: { label: "Dean Rejected", color: "text-destructive" },
  INSTITUTIONAL_HEAD_REJECTED: {
    label: "Head Rejected",
    color: "text-destructive",
  },
  RESOURCES_ALLOCATED: { label: "Resources Allocated", color: "text-primary" },
  RESOURCES_DEALLOCATED: {
    label: "Resources Released",
    color: "text-warning",
  },
  EVENT_STARTED: { label: "Started", color: "text-primary" },
  EVENT_COMPLETED: { label: "Completed", color: "text-success" },
  EVENT_CLOSED: { label: "Closed", color: "text-muted-foreground" },
  EVENT_RESUBMITTED: { label: "Resubmitted", color: "text-chart-2" },
  RESOURCE_MAINTENANCE: {
    label: "Maintenance",
    color: "text-warning",
  },
  RESOURCE_ACTIVATED: { label: "Activated", color: "text-success" },
}

export function AuditLogTable({ logs }: { logs: AuditLog[] }) {
  const sortedLogs = [...logs].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  )

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="border-border hover:bg-transparent">
            <TableHead className="text-muted-foreground">Action</TableHead>
            <TableHead className="text-muted-foreground">Actor</TableHead>
            <TableHead className="text-muted-foreground">Timestamp</TableHead>
            <TableHead className="text-muted-foreground">Details</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedLogs.map((log) => {
            const actionInfo = actionLabels[log.action] || {
              label: log.action,
              color: "text-foreground",
            }
            return (
              <TableRow key={log._id} className="border-border">
                <TableCell>
                  <span className={`text-sm font-medium ${actionInfo.color}`}>
                    {actionInfo.label}
                  </span>
                </TableCell>
                <TableCell className="text-foreground text-sm">
                  {log.actor_name}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {format(new Date(log.timestamp), "MMM d, yyyy h:mm a")}
                </TableCell>
                <TableCell className="text-muted-foreground text-xs max-w-[200px] truncate">
                  {Object.entries(log.metadata)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(", ")}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
