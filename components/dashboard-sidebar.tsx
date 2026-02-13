"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { useStore } from "@/lib/store"
import { Role, ROLE_LABELS } from "@/lib/data/types"
import { RoleSwitcher } from "@/components/role-switcher"
import {
  Calendar,
  CheckSquare,
  BarChart3,
  Shield,
  Server,
  Home,
  FileText,
  Users,
  Settings,
  Layers,
} from "lucide-react"

interface NavItem {
  href: string
  label: string
  icon: React.ReactNode
  roles: Role[]
}

const navItems: NavItem[] = [
  {
    href: "/dashboard",
    label: "Overview",
    icon: <Home className="h-4 w-4" />,
    roles: [
      Role.EVENT_COORDINATOR,
      Role.HOD,
      Role.DEAN,
      Role.INSTITUTIONAL_HEAD,
      Role.ADMIN_ITC,
    ],
  },
  {
    href: "/dashboard/coordinator",
    label: "My Events",
    icon: <Calendar className="h-4 w-4" />,
    roles: [Role.EVENT_COORDINATOR],
  },
  {
    href: "/dashboard/hod",
    label: "Department",
    icon: <CheckSquare className="h-4 w-4" />,
    roles: [Role.HOD],
  },
  {
    href: "/dashboard/dean",
    label: "School Overview",
    icon: <BarChart3 className="h-4 w-4" />,
    roles: [Role.DEAN],
  },
  {
    href: "/dashboard/head",
    label: "Institution",
    icon: <Shield className="h-4 w-4" />,
    roles: [Role.INSTITUTIONAL_HEAD],
  },
  {
    href: "/dashboard/admin",
    label: "Resources",
    icon: <Server className="h-4 w-4" />,
    roles: [Role.ADMIN_ITC],
  },
  {
    href: "/dashboard/events",
    label: "All Events",
    icon: <FileText className="h-4 w-4" />,
    roles: [
      Role.EVENT_COORDINATOR,
      Role.HOD,
      Role.DEAN,
      Role.INSTITUTIONAL_HEAD,
      Role.ADMIN_ITC,
    ],
  },
  {
    href: "/dashboard/allocations",
    label: "Allocations",
    icon: <Layers className="h-4 w-4" />,
    roles: [Role.ADMIN_ITC, Role.INSTITUTIONAL_HEAD],
  },
  {
    href: "/dashboard/audit",
    label: "Audit Log",
    icon: <Settings className="h-4 w-4" />,
    roles: [Role.ADMIN_ITC, Role.INSTITUTIONAL_HEAD],
  },
]

export function DashboardSidebar() {
  const pathname = usePathname()
  const { currentUser } = useStore()

  if (!currentUser) return null

  const filteredNav = navItems.filter((item) =>
    item.roles.includes(currentUser.role)
  )

  return (
    <aside className="flex h-full w-64 flex-col bg-sidebar border-r border-sidebar-border">
      {/* Brand */}
      <div className="flex items-center gap-2 px-4 py-5 border-b border-sidebar-border">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
          <Shield className="h-4 w-4 text-primary-foreground" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-sidebar-foreground">
            UIRGP
          </span>
          <span className="text-[10px] text-muted-foreground leading-tight">
            Resource Governance
          </span>
        </div>
      </div>

      {/* User Info */}
      <div className="px-4 py-3 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/20 text-primary text-sm font-semibold">
            {currentUser.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)}
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium text-sidebar-foreground">
              {currentUser.name}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {ROLE_LABELS[currentUser.role]}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3">
        <div className="flex flex-col gap-1">
          {filteredNav.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-primary font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                {item.icon}
                {item.label}
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Role Switcher */}
      <div className="border-t border-sidebar-border px-4 py-4">
        <RoleSwitcher />
      </div>
    </aside>
  )
}
