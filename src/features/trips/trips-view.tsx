"use client"

import { useState, useEffect } from "react"
import {
  CalendarDays,
  Heart,
  Loader2,
  Luggage,
  MapPin,
  MessageSquare,
  Users,
} from "lucide-react"
import { getMyFavorites, toggleFavorite } from "@/shared/services/api"
import { getLocalReservations, type ReservationRecord } from "./reservations-storage"

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80"

interface FavoritePropertyItem {
  id: string
  title: string
  image_url: string
  municipality: string
  state: string
  price_per_night: number
  currency: string
}

interface TripsViewProps {
  onSelectProperty: (id: string) => void
  onOpenMessages: () => void
  onExplore: () => void
  refreshTrigger?: number
}

function normalizeFavorite(raw: any): FavoritePropertyItem {
  const firstImage =
    Array.isArray(raw?.images) && raw.images.length > 0
      ? typeof raw.images[0] === "string"
        ? raw.images[0]
        : raw.images[0]?.image_url || raw.images[0]?.url
      : null

  return {
    id: String(raw?.id || raw?.property_id || ""),
    title: raw?.title || raw?.name || "Alojamiento TurisVE",
    image_url: firstImage || raw?.image_url || FALLBACK_IMAGE,
    municipality: raw?.location?.municipality || raw?.municipality || "",
    state: raw?.location?.state || raw?.state || "Venezuela",
    price_per_night: Number(
      raw?.pricing?.price_per_night ?? raw?.price_per_night ?? raw?.price ?? 0
    ),
    currency: raw?.pricing?.currency || raw?.currency || "USD",
  }
}

export function TripsView({
  onSelectProperty,
  onOpenMessages,
  onExplore,
  refreshTrigger = 0,
}: TripsViewProps) {
  const [subTab, setSubTab] = useState<"reservations" | "favorites">("reservations")
  const [reservations, setReservations] = useState<ReservationRecord[]>([])
  const [favorites, setFavorites] = useState<FavoritePropertyItem[]>([])
  const [loadingFavorites, setLoadingFavorites] = useState<boolean>(true)
  const [removingFavId, setRemovingFavId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setReservations(getLocalReservations())
    setLoadingFavorites(true)

    getMyFavorites()
      .then((data) => {
        if (!active) return
        const items = Array.isArray(data)
          ? data
          : Array.isArray(data?.items)
            ? data.items
            : []
        setFavorites(items.map(normalizeFavorite).filter((p) => Boolean(p.id)))
      })
      .catch(() => {
        if (active) setFavorites([])
      })
      .finally(() => {
        if (active) setLoadingFavorites(false)
      })

    return () => {
      active = false
    }
  }, [refreshTrigger])

  const handleRemoveFav = async (id: string) => {
    if (removingFavId) return
    setRemovingFavId(id)
    try {
      await toggleFavorite(id, true)
      setFavorites((prev) => prev.filter((p) => p.id !== id))
    } catch {
      // Mantener estado si falla la red
    } finally {
      setRemovingFavId(null)
    }
  }

  const handleContactHost = (res: ReservationRecord) => {
    if (res.whatsapp_url) {
      window.open(res.whatsapp_url, "_blank", "noopener,noreferrer")
      return
    }
    onOpenMessages()
  }

  return (
    <div className="min-h-[calc(100vh-72px)] bg-[#FAFAFA] pb-24 lg:pb-16">
      <div className="max-w-5xl mx-auto px-4 md:px-6 py-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-headline text-2xl font-extrabold text-[#171717] tracking-tight">
              Viajes y Favoritos
            </h1>
            <p className="text-sm text-[#6F6F6F] mt-0.5">
              Tus reservas confirmadas y los alojamientos que guardaste para tu próxima escapada.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Secciones de viajes"
            className="inline-flex items-center p-1 bg-[#EAEAEA] rounded-xl self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "reservations"}
              onClick={() => setSubTab("reservations")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                subTab === "reservations"
                  ? "bg-white text-[#171717] shadow-xs"
                  : "text-[#6F6F6F] hover:text-[#171717]"
              }`}
            >
              Mis Reservas ({reservations.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "favorites"}
              onClick={() => setSubTab("favorites")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                subTab === "favorites"
                  ? "bg-white text-[#171717] shadow-xs"
                  : "text-[#6F6F6F] hover:text-[#171717]"
              }`}
            >
              Favoritos ({favorites.length})
            </button>
          </div>
        </div>

        {subTab === "reservations" ? (
          reservations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5E5E5] p-10 text-center space-y-3">
              <Luggage className="w-10 h-10 text-[#A3A3A3] mx-auto" />
              <h2 className="font-headline text-lg font-bold text-[#171717]">
                Aún no tienes viajes programados
              </h2>
              <p className="text-sm text-[#6F6F6F] max-w-sm mx-auto">
                Explora posadas y casas verificadas en Venezuela y cotiza tus fechas en segundos.
              </p>
              <button
                type="button"
                onClick={onExplore}
                className="mt-2 px-5 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Explorar destinos
              </button>
            </div>
          ) : (
            <div data-testid="reservations-list" className="space-y-4">
              {reservations.map((res) => (
                <article
                  key={res.id}
                  className="bg-white rounded-2xl border border-[#E5E5E5] overflow-hidden flex flex-col sm:flex-row"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProperty(res.property_id)}
                    className="sm:w-56 h-44 sm:h-auto shrink-0 overflow-hidden bg-neutral-200 cursor-pointer"
                  >
                    <img
                      src={res.property_image || FALLBACK_IMAGE}
                      alt={res.property_title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </button>

                  <div className="flex-1 p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-emerald-700">
                          Reserva confirmada · Anfitrión: {res.host_name}
                        </span>
                        <span className="font-headline font-extrabold text-base text-[#171717] tabular-nums">
                          ${res.total_amount} {res.currency}
                        </span>
                      </div>

                      <h2 className="font-headline text-lg font-bold text-[#171717]">
                        {res.property_title}
                      </h2>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#6F6F6F]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {res.location_label}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <CalendarDays className="w-3.5 h-3.5" />
                          {res.check_in} → {res.check_out} ({res.nights}{" "}
                          {res.nights === 1 ? "noche" : "noches"})
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Users className="w-3.5 h-3.5" />
                          {res.guests} {res.guests === 1 ? "huésped" : "huéspedes"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#F0F0F0]">
                      <button
                        type="button"
                        onClick={() => onSelectProperty(res.property_id)}
                        className="px-4 py-2 rounded-xl bg-[#171717] text-white text-xs font-bold hover:bg-neutral-800 transition-colors cursor-pointer"
                      >
                        Ver alojamiento
                      </button>
                      <button
                        type="button"
                        onClick={() => handleContactHost(res)}
                        className="px-4 py-2 rounded-xl border border-[#E5E5E5] bg-white text-[#171717] text-xs font-bold hover:border-[#171717] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Escribir al anfitrión</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )
        ) : loadingFavorites ? (
          <div className="bg-white rounded-2xl border border-[#E5E5E5] p-10 text-center space-y-3">
            <Loader2 className="w-7 h-7 animate-spin text-[#E11D48] mx-auto" />
            <p className="text-sm font-medium text-[#6F6F6F]">Cargando tus favoritos...</p>
          </div>
        ) : favorites.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5E5E5] p-10 text-center space-y-3">
            <Heart className="w-10 h-10 text-[#A3A3A3] mx-auto" />
            <h2 className="font-headline text-lg font-bold text-[#171717]">
              Sin favoritos guardados
            </h2>
            <p className="text-sm text-[#6F6F6F] max-w-sm mx-auto">
              Toca el corazón en cualquier posada o cabaña para tenerla siempre a mano.
            </p>
            <button
              type="button"
              onClick={onExplore}
              className="mt-2 px-5 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Explorar hospedajes
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {favorites.map((prop) => (
              <article
                key={prop.id}
                className="bg-white rounded-2xl border border-[#E5E5E5] overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-neutral-200">
                  <button
                    type="button"
                    onClick={() => onSelectProperty(prop.id)}
                    className="block w-full h-full cursor-pointer"
                  >
                    <img
                      src={prop.image_url}
                      alt={prop.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                  <button
                    type="button"
                    disabled={removingFavId === prop.id}
                    onClick={() => handleRemoveFav(prop.id)}
                    aria-label={`Quitar ${prop.title} de favoritos`}
                    className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 text-[#E11D48] inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
                  >
                    <Heart className="w-4 h-4 fill-[#E11D48]" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectProperty(prop.id)}
                  className="p-4 text-left flex-1 flex flex-col justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <h3 className="font-headline font-bold text-base text-[#171717] truncate">
                      {prop.title}
                    </h3>
                    <p className="text-xs text-[#6F6F6F]">
                      {[prop.municipality, prop.state].filter(Boolean).join(", ")}
                    </p>
                  </div>
                  <p className="font-headline font-extrabold text-sm text-[#E11D48] tabular-nums">
                    ${prop.price_per_night} / noche
                  </p>
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
