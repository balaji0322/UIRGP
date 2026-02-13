"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useStore } from "@/lib/store"
import { ROLE_LABELS } from "@/lib/data/types"

export function RoleSwitcher() {
  const { users, currentUser, setCurrentUser } = useStore()

  if (!currentUser) return null

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
        Switch Role
      </span>
      <Select value={currentUser._id} onValueChange={setCurrentUser}>
        <SelectTrigger className="h-9 bg-secondary border-border text-foreground text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="bg-card border-border">
          {users.map((user) => (
            <SelectItem key={user._id} value={user._id} className="text-foreground">
              <div className="flex flex-col">
                <span className="text-sm">{user.name}</span>
                <span className="text-[11px] text-muted-foreground">
                  {ROLE_LABELS[user.role]}
                </span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
