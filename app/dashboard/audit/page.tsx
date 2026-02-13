"use client"

import { useStore } from "@/lib/store"
import { AuditLogTable } from "@/components/audit-log-table"

export default function AuditPage() {
  const { auditLogs } = useStore()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Audit Log</h1>
        <p className="text-sm text-muted-foreground">
          Complete audit trail of all system actions
        </p>
      </div>
      <AuditLogTable logs={auditLogs} />
    </div>
  )
}
