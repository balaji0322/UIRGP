"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { type Resource } from "@/lib/data/types"

export function ResourceTable({
  resources,
  actions,
}: {
  resources: Resource[]
  actions?: (resource: Resource) => React.ReactNode
}) {
  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="border-border hover:bg-transparent">
            <TableHead className="text-muted-foreground">Name</TableHead>
            <TableHead className="text-muted-foreground">Type</TableHead>
            <TableHead className="text-muted-foreground">Capacity</TableHead>
            <TableHead className="text-muted-foreground">Location</TableHead>
            <TableHead className="text-muted-foreground">Status</TableHead>
            {actions && (
              <TableHead className="text-muted-foreground text-right">
                Actions
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {resources.map((resource) => (
            <TableRow key={resource._id} className="border-border">
              <TableCell className="font-medium text-foreground">
                {resource.name}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {resource.type.replace(/_/g, " ")}
              </TableCell>
              <TableCell className="text-foreground">
                {resource.total_capacity}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {resource.location}
              </TableCell>
              <TableCell>
                <Badge
                  variant="outline"
                  className={
                    resource.active_status
                      ? "bg-success/15 text-success border-success/30"
                      : "bg-destructive/15 text-destructive border-destructive/30"
                  }
                >
                  {resource.active_status ? "Active" : "Maintenance"}
                </Badge>
              </TableCell>
              {actions && (
                <TableCell className="text-right">
                  {actions(resource)}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
