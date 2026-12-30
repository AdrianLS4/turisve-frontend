"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { RefreshCw, ArrowLeft } from "lucide-react"
import { AuthGate } from "@/shared/components/auth-gate"
import { getMyProperties, getPropertyById } from "@/shared/services/api"
import { OwnerPropertyStudio } from "@/features/owner-studio/owner-property-studio"
import {
  normalizeOwnerProperty,
  type NormalizedOwnerProperty,
} from "@/features/owner-studio/ownerMetrics"

/**
 * Ruta "/perfil/propiedad/[id]" — Estudio de gestión del anfitrión para una de sus posadas
 * Carga desde GET /properties/me (soporta estados approved, paused, pending, suspended y F5).
 */
export default function OwnerPropertyDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const propertyId = params?.id

  const [property, setProperty] = useState<NormalizedOwnerProperty | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!propertyId) return
    let mounted = true
    setLoading(true)
    setErrorMsg(null)

    const loadOwnerProperty = async () => {
      try {
        const myProps = await getMyProperties()
        const found = Array.isArray(myProps)
          ? myProps.find((p: any) => String(p.id || p.property_id) === String(propertyId))
          : null

        if (!found) {
          if (mounted) {
            setErrorMsg("No encontramos esta posada en tu portafolio de anfitrión.")
            setProperty(null)
          }
          return
        }

        // Si está aprobada, enriquecemos con GET /properties/{id} para traer rating y review_count en vivo
        let merged = found
        if (String(found.status).toLowerCase() === "approved") {
          const publicDetail = await getPropertyById(propertyId).catch(() => null)
          if (publicDetail) {
            merged = {
              ...found,
              ...publicDetail,
              status: found.status,
              total_clicks: found.total_clicks ?? publicDetail?.metrics?.total_clicks ?? null,
            }
          }
        }

        if (mounted) {
          setProperty(normalizeOwnerProperty(merged))
        }
      } catch {
        if (mounted) {
          setErrorMsg("No se pudo cargar el panel de esta posada.")
          setProperty(null)
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadOwnerProperty()
    return () => {
      mounted = false
    }
  }, [propertyId])

  return (
    <AuthGate>
      {loading ? (
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
          <div className="flex flex-col items-center gap-3">
            <RefreshCw className="w-7 h-7 animate-spin text-[#E11D48]" />
            <p className="text-sm font-medium text-[#6F6F6F]">Cargando panel de posada...</p>
          </div>
        </div>
      ) : errorMsg || !property ? (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAFAFA] px-4 text-center gap-4">
          <p className="font-headline text-lg font-bold text-[#171717]">
            {errorMsg || "Posada no encontrada"}
          </p>
          <button
            type="button"
            onClick={() => router.push("/perfil")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#171717] text-white text-xs font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al Perfil</span>
          </button>
        </div>
      ) : (
        <OwnerPropertyStudio
          property={property}
          onBack={() => router.push("/perfil")}
          onViewPublicDetail={(id) => router.push(`/propiedad/${id}`)}
          onPropertyUpdated={(updated) => setProperty(updated)}
          onPropertyDeleted={() => router.push("/perfil")}
        />
      )}
    </AuthGate>
  )
}
