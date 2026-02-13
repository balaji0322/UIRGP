"use client"

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts"
import { useStore } from "@/lib/store"
import { format, addDays, startOfDay } from "date-fns"

export function OccupancyTimeline({
  resourceId,
  days = 14,
}: {
  resourceId?: string
  days?: number
}) {
  const { allocations, resources } = useStore()

  const today = startOfDay(new Date())
  const data = Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i)
    const dateEnd = addDays(date, 1)

    const dayAllocations = allocations.filter((a) => {
      if (resourceId && a.resource_id !== resourceId) return false
      const aStart = new Date(a.start_time)
      const aEnd = new Date(a.end_time)
      return aStart < dateEnd && aEnd > date
    })

    const uniqueResources = new Set(dayAllocations.map((a) => a.resource_id))
    const totalResources = resourceId
      ? 1
      : resources.filter((r) => r.active_status).length

    return {
      date: format(date, "MMM d"),
      allocations: dayAllocations.length,
      utilization: totalResources > 0
        ? Math.round((uniqueResources.size / totalResources) * 100)
        : 0,
    }
  })

  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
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
            label={{
              value: "Utilization %",
              angle: -90,
              position: "insideLeft",
              fill: "hsl(215, 12%, 55%)",
              fontSize: 11,
            }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(220, 13%, 11%)",
              border: "1px solid hsl(220, 12%, 18%)",
              borderRadius: "8px",
              color: "hsl(210, 20%, 95%)",
              fontSize: 12,
            }}
            labelStyle={{ color: "hsl(210, 20%, 95%)" }}
          />
          <Bar dataKey="utilization" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => (
              <Cell
                key={index}
                fill={
                  entry.utilization > 80
                    ? "hsl(0, 72%, 51%)"
                    : entry.utilization > 50
                    ? "hsl(45, 93%, 47%)"
                    : "hsl(173, 58%, 39%)"
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
