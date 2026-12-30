"use client"

import { useRouter } from "next/navigation"
import { AuthGate } from "@/shared/components/auth-gate"
import { BottomNav, NavTab } from "@/shared/components/bottom-nav"
import { PropertyGrid } from "@/features/explore/property-grid"

/**
 * Ruta raíz "/" — Vista Explorar (Catálogo Social + Scroll Infinito SEEK)
 */
export default function ExplorePage() {
  const router = useRouter()

  const handleTabChange = (tab: NavTab) => {
    if (tab === "profile") {
      router.push("/perfil")
    } else if (tab === "trips") {
      router.push("/viajes")
    } else if (tab === "explore") {
      router.push("/")
    }
  }

  return (
    <AuthGate>
      <div className="min-h-screen bg-[#FAFAFA]">
        <PropertyGrid
          activeTab="explore"
          onTabChange={handleTabChange}
          onSelectProperty={(id) => router.push(`/propiedad/${id}`)}
        />
        <BottomNav activeTab="explore" onTabChange={handleTabChange} />
      </div>
    </AuthGate>
  )
}
