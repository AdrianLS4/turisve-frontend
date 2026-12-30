"use client"

import { useRouter } from "next/navigation"
import { AuthGate } from "@/shared/components/auth-gate"
import { BottomNav, NavTab } from "@/shared/components/bottom-nav"
import { UserProfile } from "@/features/profile/user-profile"

/**
 * Ruta "/perfil" — Perfil Editorial (Turista y Anfitrión + Configuración)
 */
export default function ProfilePage() {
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
      <div className="min-h-screen bg-[#FAFAFA] pb-20 lg:pb-10">
        <UserProfile
          onBack={() => router.push("/")}
          onSelectProperty={(id) => router.push(`/perfil/propiedad/${id}`)}
        />
        <BottomNav activeTab="profile" onTabChange={handleTabChange} />
      </div>
    </AuthGate>
  )
}
