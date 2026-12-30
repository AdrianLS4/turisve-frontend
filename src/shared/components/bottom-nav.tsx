"use client"

import { usePathname, useRouter } from "next/navigation"
import { Compass, Luggage, MessageSquare, User } from "lucide-react"

export type NavTab = "explore" | "trips" | "messages" | "profile"

interface BottomNavProps {
  activeTab?: NavTab
  onTabChange?: (tab: NavTab) => void
}

const items: { id: NavTab; label: string; href: string; icon: any }[] = [
  { id: "explore", label: "Explorar", href: "/", icon: Compass },
  { id: "trips", label: "Viajes", href: "/viajes", icon: Luggage },
  { id: "messages", label: "Mensajería", href: "/?tab=messages", icon: MessageSquare },
  { id: "profile", label: "Perfil", href: "/perfil", icon: User },
]

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  const pathname = usePathname()
  const router = useRouter()

  const resolvedActive: NavTab =
    activeTab ||
    (pathname?.startsWith("/perfil")
      ? "profile"
      : pathname?.startsWith("/viajes")
        ? "trips"
        : "explore")

  const handleClick = (item: (typeof items)[number]) => {
    if (onTabChange) {
      onTabChange(item.id)
      return
    }
    router.push(item.href)
  }

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#E5E5E5] grid grid-cols-4 lg:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon
        const isActive = resolvedActive === item.id

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleClick(item)}
            aria-current={isActive ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
              isActive
                ? "text-[#E11D48] font-bold"
                : "text-[#6F6F6F] hover:text-[#171717] font-medium"
            }`}
          >
            <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 1.9} />
            <span className="text-[10px] tracking-[0.5px] leading-none">{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
