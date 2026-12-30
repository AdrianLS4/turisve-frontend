"use client"

import { useState, useEffect } from "react"
import { RefreshCw } from "lucide-react"
import { WelcomeAuth } from "@/features/auth/welcome-auth"

interface AuthGateProps {
  children: React.ReactNode
}

/**
 * Guardia de sesión para rutas que requieren usuario autenticado (Explorar / Perfil).
 */
export function AuthGate({ children }: AuthGateProps) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [checkingAuth, setCheckingAuth] = useState<boolean>(true)

  useEffect(() => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("sb-access-token") : null
    if (token) {
      setIsAuthenticated(true)
    }
    setCheckingAuth(false)
  }, [])

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
        <RefreshCw className="w-6 h-6 animate-spin text-neutral-400" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <WelcomeAuth onSuccess={() => setIsAuthenticated(true)} />
  }

  return <>{children}</>
}
