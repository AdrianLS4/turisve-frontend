"use client"

import { useState, useEffect } from "react"
import { BottomNav, NavTab } from "@/components/bottom-nav"
import { PropertyGrid } from "@/components/property-grid"
import { PropertyDetail } from "@/components/property-detail"
import { UserProfile } from "@/components/user-profile"
import { WelcomeAuth } from "@/components/welcome-auth"
import { FavoritesView } from "@/components/favorites-view"
import { FavoritesProvider, useFavorites } from "@/context/favorites-context"
import { getPropertyById } from "@/services/api"
import { RefreshCw, Compass, CalendarCheck, ArrowLeft, AlertCircle } from "lucide-react"

function HomeContent() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [checkingAuth, setCheckingAuth] = useState<boolean>(true)
  const [activeTab, setActiveTab] = useState<NavTab>("explore")

  // Navegación a detalle
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null)
  const [selectedProperty, setSelectedProperty] = useState<any | null>(null)
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false)

  const { limitAlert, dismissLimitAlert } = useFavorites()

  useEffect(() => {
    const token = localStorage.getItem("sb-access-token")
    if (token) {
      setIsAuthenticated(true)
    }
    setCheckingAuth(false)
  }, [])

  const handleSelectProperty = async (id: string) => {
    setSelectedPropertyId(id)
    setLoadingDetail(true)
    try {
      const data = await getPropertyById(id)
      setSelectedProperty(data)
    } catch (err) {
      console.error("Error fetching property detail:", err)
      setSelectedProperty(null)
    } finally {
      setLoadingDetail(false)
    }
  }

  const handleBackToList = () => {
    setSelectedPropertyId(null)
    setSelectedProperty(null)
  }

  const handleTabChange = (tab: NavTab) => {
    setSelectedPropertyId(null)
    setSelectedProperty(null)
    setActiveTab(tab)
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <RefreshCw className="w-6 h-6 animate-spin text-neutral-400" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <WelcomeAuth onSuccess={() => setIsAuthenticated(true)} />
  }

  if (selectedPropertyId) {
    if (loadingDetail && !selectedProperty) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-white">
          <div className="flex flex-col items-center gap-3">
            <RefreshCw className="w-8 h-8 animate-spin text-black" />
            <p className="text-sm font-medium text-neutral-600">Cargando posada...</p>
          </div>
        </div>
      )
    }

    if (selectedProperty) {
      return <PropertyDetail property={selectedProperty} onBack={handleBackToList} />
    }
  }

  if (activeTab === "profile") {
    return (
      <div className="min-h-screen bg-white pb-20">
        <UserProfile onBack={() => setActiveTab("explore")} />
        <BottomNav activeTab={activeTab} onTabChange={handleTabChange} />
      </div>
    )
  }

  if (activeTab === "favorites") {
    return (
      <>
        <FavoritesView
          onSelectProperty={handleSelectProperty}
          onBackToHome={() => setActiveTab("explore")}
        />
        <BottomNav activeTab={activeTab} onTabChange={handleTabChange} />
      </>
    )
  }

  if (activeTab === "trips") {
    return (
      <div className="min-h-screen bg-white pb-20 px-4 py-8 max-w-4xl mx-auto">
        <button
          onClick={() => setActiveTab("explore")}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-full mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a Home
        </button>
        <div className="flex flex-col items-center justify-center text-center py-16 border border-dashed border-neutral-200 rounded-2xl">
          <Compass className="w-10 h-10 text-neutral-700 mb-3" />
          <h2 className="text-lg font-bold text-neutral-900">Mis Viajes y Reseñas</h2>
          <p className="text-xs text-neutral-500 max-w-sm mt-1">
            Aquí aparecerán las estadías realizadas junto con tus comentarios y calificaciones.
          </p>
        </div>
        <BottomNav activeTab={activeTab} onTabChange={handleTabChange} />
      </div>
    )
  }

  if (activeTab === "bookings") {
    return (
      <div className="min-h-screen bg-white pb-20 px-4 py-8 max-w-4xl mx-auto">
        <button
          onClick={() => setActiveTab("explore")}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-full mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a Home
        </button>
        <div className="flex flex-col items-center justify-center text-center py-16 border border-dashed border-neutral-200 rounded-2xl">
          <CalendarCheck className="w-10 h-10 text-neutral-700 mb-3" />
          <h2 className="text-lg font-bold text-neutral-900">Mis Reservas</h2>
          <p className="text-xs text-neutral-500 max-w-sm mt-1">
            Gestiona tus reservas pendientes, condiciones del alojamiento y datos del propietario.
          </p>
        </div>
        <BottomNav activeTab={activeTab} onTabChange={handleTabChange} />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-neutral-50 pb-16">
      {/* Alerta flotante si alcanza el límite de 20 favoritos desde Home */}
      {limitAlert && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md p-3.5 rounded-xl bg-amber-950 text-amber-100 border border-amber-700 shadow-xl flex items-start justify-between gap-3 text-xs">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{limitAlert}</span>
          </div>
          <button
            type="button"
            onClick={dismissLimitAlert}
            className="font-bold text-amber-300 hover:underline shrink-0 cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      <PropertyGrid onSelectProperty={handleSelectProperty} />
      <BottomNav activeTab={activeTab} onTabChange={handleTabChange} />
    </div>
  )
}

export default function Home() {
  return (
    <FavoritesProvider>
      <HomeContent />
    </FavoritesProvider>
  )
}