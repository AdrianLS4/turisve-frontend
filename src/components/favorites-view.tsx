"use client"

import { Heart, Trash2, ArrowLeft, AlertCircle, Loader2 } from "lucide-react"
import { useFavorites, MAX_FAVORITES } from "@/context/favorites-context"
import { PropertyCard } from "./property-card"

interface FavoritesViewProps {
  onSelectProperty: (id: string) => void
  onBackToHome: () => void
}

export function FavoritesView({ onSelectProperty, onBackToHome }: FavoritesViewProps) {
  const { favorites, loadingFavorites, clearFavorites, limitAlert, dismissLimitAlert } = useFavorites()

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Cabecera */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToHome}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-700 bg-white border border-neutral-200 hover:bg-neutral-100 rounded-full transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Home
            </button>
            <div>
              <h1 className="text-xl font-bold text-neutral-900 flex items-center gap-2">
                <Heart className="w-5 h-5 fill-rose-500 text-rose-500" />
                Mis Posadas Favoritas
              </h1>
              <p className="text-xs text-neutral-500">
                {favorites.length} de {MAX_FAVORITES} posadas guardadas
              </p>
            </div>
          </div>

          {favorites.length > 0 && (
            <button
              type="button"
              onClick={clearFavorites}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Limpiar lista
            </button>
          )}
        </div>

        {/* Mensaje informativo al alcanzar el límite de 20 favoritos */}
        {(limitAlert || favorites.length >= MAX_FAVORITES) && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start justify-between gap-3 text-xs text-amber-900">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                {limitAlert ||
                  `Has alcanzado el máximo permitido de ${MAX_FAVORITES} posadas favoritas. Quita alguna si deseas guardar otra.`}
              </span>
            </div>
            {limitAlert && (
              <button
                type="button"
                onClick={dismissLimitAlert}
                className="text-amber-700 font-semibold hover:underline shrink-0 cursor-pointer"
              >
                Entendido
              </button>
            )}
          </div>
        )}

        {/* Listado, Cargando o Estado Vacío */}
        {loadingFavorites && favorites.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-rose-500" />
            <p className="text-xs text-neutral-500">Sincronizando tus favoritos...</p>
          </div>
        ) : favorites.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-20 px-4 bg-white border border-dashed border-neutral-200 rounded-2xl">
            <Heart className="w-10 h-10 text-rose-400 mb-3" />
            <h2 className="text-base font-bold text-neutral-900">Aún no tienes posadas favoritas</h2>
            <p className="text-xs text-neutral-500 max-w-sm mt-1 mb-5">
              Toca el corazón en cualquier posada del inicio para guardarla aquí y tenerla siempre a mano.
            </p>
            <button
              type="button"
              onClick={onBackToHome}
              className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Explorar posadas
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {favorites.map((p) => {
              const id = p.property_id || p.id
              return (
                <div
                  key={id}
                  onClick={() => onSelectProperty(id)}
                  className="cursor-pointer transition-transform duration-200 hover:-translate-y-1"
                >
                  <PropertyCard property={p} />
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}