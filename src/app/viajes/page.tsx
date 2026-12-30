"use client"

import { useRouter } from "next/navigation"
import { Compass, Luggage, MessageSquare, User } from "lucide-react"
import { AuthGate } from "@/shared/components/auth-gate"
import { BottomNav, NavTab } from "@/shared/components/bottom-nav"
import { TripsView } from "@/features/trips/trips-view"

const DESKTOP_NAV: { id: NavTab; label: string; icon: any }[] = [
  { id: "explore", label: "Explorar", icon: Compass },
  { id: "trips", label: "Viajes", icon: Luggage },
  { id: "messages", label: "Mensajería", icon: MessageSquare },
  { id: "profile", label: "Perfil", icon: User },
]

/**
 * Ruta "/viajes" — Viajes confirmados y Alojamientos Favoritos
 */
export default function TripsPage() {
  const router = useRouter()

  const handleTabChange = (tab: NavTab) => {
    if (tab === "explore") {
      router.push("/")
    } else if (tab === "trips") {
      router.push("/viajes")
    } else if (tab === "profile") {
      router.push("/perfil")
    }
  }

  return (
    <AuthGate>
      <div className="min-h-screen bg-[#FAFAFA] text-[#171717] flex flex-col">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#E5E5E5]">
          <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 lg:h-[72px] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="flex items-center gap-3 shrink-0 cursor-pointer"
              aria-label="TurisVE Inicio"
            >
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-gradient-to-br from-[#E11D48] to-[#BE123C] flex items-center justify-center shadow-sm">
                <span className="font-headline font-extrabold text-[18px] text-white leading-none">
                  T
                </span>
              </div>
              <span className="font-headline font-bold text-[16px] tracking-[-0.2px] text-[#171717]">
                TurisVE
              </span>
            </button>

            <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-6 shrink-0">
              {DESKTOP_NAV.map((item) => {
                const Icon = item.icon
                const isActive = item.id === "trips"
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleTabChange(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-flex items-center gap-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? "text-[#E11D48]"
                        : "text-[#6F6F6F] hover:text-[#171717]"
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.4 : 1.9} />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>
        </header>

        <TripsView
          onSelectProperty={(id) => router.push(`/propiedad/${id}`)}
          onOpenMessages={() => router.push("/")}
          onExplore={() => router.push("/")}
        />

        <BottomNav activeTab="trips" onTabChange={handleTabChange} />
      </div>
    </AuthGate>
  )
}
