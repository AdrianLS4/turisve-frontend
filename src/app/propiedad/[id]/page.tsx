"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { RefreshCw, ArrowLeft } from "lucide-react"
import { getPropertyById, extractApiErrorMessage } from "@/shared/services/api"
import { PropertyDetail } from "@/features/property-detail/property-detail"

/**
 * Ruta "/propiedad/[id]" — Detalle público compartible de una posada (soporta F5, Atrás y deep-links)
 */
export default function PropertyDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const propertyId = params?.id

  const [property, setProperty] = useState<any | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!propertyId) return
    let mounted = true
    setLoading(true)
    setErrorMsg(null)

    getPropertyById(propertyId)
      .then((data) => {
        if (mounted) setProperty(data)
      })
      .catch((err) => {
        if (mounted) {
          setErrorMsg(extractApiErrorMessage(err, "No se pudo cargar este alojamiento."))
          setProperty(null)
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [propertyId])

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back()
    } else {
      router.push("/")
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-7 h-7 animate-spin text-[#E11D48]" />
          <p className="text-sm font-medium text-[#6F6F6F]">Cargando posada...</p>
        </div>
      </div>
    )
  }

  if (errorMsg || !property) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAFAFA] px-4 text-center gap-4">
        <p className="font-headline text-lg font-bold text-[#171717]">
          {errorMsg || "Alojamiento no encontrado"}
        </p>
        <button
          type="button"
          onClick={() => router.push("/")}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#171717] text-white text-xs font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a Explorar</span>
        </button>
      </div>
    )
  }

  return (
    <PropertyDetail
      property={property}
      onBack={handleBack}
      onOpenTrips={() => router.push("/viajes")}
    />
  )
}
