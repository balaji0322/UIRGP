"use client"

import { useStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Bell, LogOut } from "lucide-react"
import { format } from "date-fns"
import Link from "next/link"

export function DashboardHeader() {
  const { notifications, markNotificationRead, currentUser } = useStore()
  const unreadCount = notifications.filter((n) => !n.read).length

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-card px-6">
      <div className="flex items-center gap-3">
        <h2 className="text-sm font-medium text-foreground">
          {currentUser?.department}
        </h2>
        <span className="text-muted-foreground text-xs">|</span>
        <span className="text-xs text-muted-foreground">
          {currentUser?.school}
        </span>
      </div>

      <div className="flex items-center gap-2">
        {/* Notifications */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative text-muted-foreground hover:text-foreground"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {unreadCount}
                </span>
              )}
              <span className="sr-only">Notifications</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-80 bg-card border-border p-0"
            align="end"
          >
            <div className="px-4 py-3 border-b border-border">
              <h4 className="text-sm font-medium text-foreground">
                Notifications
              </h4>
            </div>
            <div className="max-h-[300px] overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No notifications
                </div>
              ) : (
                notifications.slice(0, 10).map((n) => (
                  <div
                    key={n.id}
                    className={`flex flex-col gap-1 px-4 py-3 border-b border-border cursor-pointer hover:bg-secondary/50 ${
                      !n.read ? "bg-primary/5" : ""
                    }`}
                    onClick={() => markNotificationRead(n.id)}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-foreground">
                        {n.title}
                      </span>
                      {!n.read && (
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {n.message}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {format(new Date(n.timestamp), "MMM d, h:mm a")}
                    </span>
                  </div>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* Logout / Back to landing */}
        <Link href="/">
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
            <span className="sr-only">Log out</span>
          </Button>
        </Link>
      </div>
    </header>
  )
}
