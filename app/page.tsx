"use client"

import { useRouter } from "next/navigation"
import { useStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Role, ROLE_LABELS } from "@/lib/data/types"
import {
  Shield,
  Calendar,
  CheckSquare,
  BarChart3,
  Server,
  ArrowRight,
} from "lucide-react"

const roleIcons: Record<Role, React.ReactNode> = {
  [Role.EVENT_COORDINATOR]: <Calendar className="h-5 w-5" />,
  [Role.HOD]: <CheckSquare className="h-5 w-5" />,
  [Role.DEAN]: <BarChart3 className="h-5 w-5" />,
  [Role.INSTITUTIONAL_HEAD]: <Shield className="h-5 w-5" />,
  [Role.ADMIN_ITC]: <Server className="h-5 w-5" />,
}

const roleDescriptions: Record<Role, string> = {
  [Role.EVENT_COORDINATOR]:
    "Create events, manage lifecycle, request resources, and track approvals.",
  [Role.HOD]:
    "Review department events, approve or reject at HOD stage, monitor occupancy.",
  [Role.DEAN]:
    "School-wide event visibility, Dean-level approvals, conflict resolution.",
  [Role.INSTITUTIONAL_HEAD]:
    "Final approval authority, global occupancy view, institution-wide oversight.",
  [Role.ADMIN_ITC]:
    "Manage resources, update capacities, handle maintenance, view all allocations.",
}

export default function LandingPage() {
  const router = useRouter()
  const { users, setCurrentUser } = useStore()

  const handleRoleSelect = (userId: string) => {
    setCurrentUser(userId)

    const user = users.find((u) => u._id === userId)
    if (!user) return

    const routeMap: Record<Role, string> = {
      [Role.EVENT_COORDINATOR]: "/dashboard/coordinator",
      [Role.HOD]: "/dashboard/hod",
      [Role.DEAN]: "/dashboard/dean",
      [Role.INSTITUTIONAL_HEAD]: "/dashboard/head",
      [Role.ADMIN_ITC]: "/dashboard/admin",
    }
    router.push(routeMap[user.role])
  }

  const usersByRole = Object.values(Role).map((role) => ({
    role,
    users: users.filter((u) => u.role === role),
  }))

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="mb-10 flex flex-col items-center gap-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Shield className="h-7 w-7" />
        </div>
        <h1 className="text-3xl font-bold text-foreground text-balance">
          Unified Institutional Resource Governance Platform
        </h1>
        <p className="max-w-xl text-muted-foreground leading-relaxed">
          Multi-level approval-based resource allocation system with
          conflict-free scheduling, strict role separation, and real-time
          availability tracking.
        </p>
      </div>

      <div className="grid w-full max-w-5xl gap-4 md:grid-cols-2 lg:grid-cols-3">
        {usersByRole.map(({ role, users: roleUsers }) => (
          <Card
            key={role}
            className="bg-card border-border hover:border-primary/40 transition-colors"
          >
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  {roleIcons[role]}
                </div>
                <CardTitle className="text-sm font-semibold text-foreground">
                  {ROLE_LABELS[role]}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="text-xs text-muted-foreground leading-relaxed">
                {roleDescriptions[role]}
              </p>
              <div className="flex flex-col gap-2">
                {roleUsers.map((user) => (
                  <Button
                    key={user._id}
                    variant="outline"
                    className="justify-between border-border text-foreground hover:bg-primary/10 hover:border-primary/30 hover:text-foreground"
                    onClick={() => handleRoleSelect(user._id)}
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                        {user.name[0]}
                      </span>
                      <span className="text-sm">{user.name}</span>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-10 text-center">
        <p className="text-xs text-muted-foreground">
          UIRGP Demo - Select a role above to explore the platform
        </p>
      </div>
    </div>
  )
}
