"use client"

import { Home, Heart, Compass, CalendarCheck, User } from "lucide-react"

export type NavTab = "explore" | "favorites" | "trips" | "bookings" | "profile"

interface BottomNavProps {
  activeTab: NavTab
  onTabChange: (tab: NavTab) => void
}

const items: { id: NavTab; label: string; icon: any }[] = [
  { id: "explore", label: "Home", icon: Home },
  { id: "favorites", label: "Favoritos", icon: Heart },
  { id: "trips", label: "Viajes", icon: Compass },
  { id: "bookings", label: "Reservas", icon: CalendarCheck },
  { id: "profile", label: "Perfil", icon: User },
]

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-0 left-0 z-50 flex w-full items-center justify-around border-t border-neutral-100 bg-white px-2 py-2.5 shadow-lg"
    >
      {items.map((item) => {
        const Icon = item.icon
        const isActive = activeTab === item.id

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onTabChange(item.id)}
            aria-current={isActive ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-1 text-[11px] font-medium transition-all cursor-pointer ${
              isActive ? "text-rose-500 font-semibold" : "text-neutral-400 hover:text-neutral-700"
            }`}
          >
            <Icon className={`h-5 w-5 ${isActive ? "text-rose-500" : "text-neutral-500"}`} />
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}