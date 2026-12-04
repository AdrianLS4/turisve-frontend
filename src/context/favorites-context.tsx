"use client"

import React, { createContext, useContext, useState, useEffect, useCallback } from "react"
import { toggleFavorite as toggleFavoriteApi, getMyFavorites } from "@/services/api"

export const MAX_FAVORITES = 20

export interface FavoriteProperty {
  id: string
  property_id?: string
  name?: string
  title?: string
  state?: string
  municipality?: string
  location?: {
    state?: string
    municipality?: string
  }
  category?: string
  price_per_night?: number
  price?: number
  currency?: string
  image_url?: string
  image?: string
  images?: Array<{ image_url: string }>
  is_verified?: boolean
  effective_score?: number
}

interface FavoritesContextType {
  favorites: FavoriteProperty[]
  loadingFavorites: boolean
  isFavorite: (id: string) => boolean
  toggleFavorite: (property: FavoriteProperty) => void
  removeFavorite: (id: string) => void
  clearFavorites: () => void
  limitAlert: string | null
  dismissLimitAlert: () => void
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined)

const STORAGE_KEY = "turisve_favorites_v1"

// Normaliza el objeto PropiedadResponse de GET /properties/favorites/me
const normalizeProperty = (p: any): FavoriteProperty => {
  const id = p.property_id || p.id
  const img =
    p.image_url ||
    p.image ||
    (Array.isArray(p.images) && p.images[0]?.image_url) ||
    ""
  const price = p.price_per_night ?? p.pricing?.price_per_night ?? p.price ?? 0

  return {
    ...p,
    id,
    property_id: id,
    image_url: img,
    image: img,
    price_per_night: price,
    price: price,
  }
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favorites, setFavorites] = useState<FavoriteProperty[]>([])
  const [loadingFavorites, setLoadingFavorites] = useState<boolean>(false)
  const [limitAlert, setLimitAlert] = useState<string | null>(null)

  const persistLocal = (nextList: FavoriteProperty[]) => {
    setFavorites(nextList)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList))
    } catch (e) {
      console.warn("Error guardando favoritos localmente:", e)
    }
  }

  // Cargar primero desde localStorage (respuesta instantánea) y sincronizar con GET /properties/favorites/me
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          setFavorites(parsed.slice(0, MAX_FAVORITES))
        }
      }
    } catch (e) {
      console.warn("Error leyendo favoritos locales:", e)
    }

    const token = typeof window !== "undefined" ? localStorage.getItem("sb-access-token") : null
    if (!token) return

    let isMounted = true
    setLoadingFavorites(true)

    getMyFavorites()
      .then((serverList) => {
        if (isMounted && Array.isArray(serverList)) {
          const normalized = serverList
            .filter((item) => item && (item.property_id || item.id))
            .map(normalizeProperty)
            .slice(0, MAX_FAVORITES)
          persistLocal(normalized)
        }
      })
      .finally(() => {
        if (isMounted) setLoadingFavorites(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const isFavorite = useCallback(
    (id: string) => {
      if (!id) return false
      return favorites.some((item) => (item.property_id || item.id) === id)
    },
    [favorites]
  )

  const toggleFavorite = useCallback(
    (property: FavoriteProperty) => {
      const id = property.property_id || property.id
      if (!id) return

      const exists = favorites.some((item) => (item.property_id || item.id) === id)

      if (exists) {
        const updated = favorites.filter((item) => (item.property_id || item.id) !== id)
        persistLocal(updated)
        setLimitAlert(null)
        // DELETE /properties/{id}/favorite
        toggleFavoriteApi(id, true).catch(() => {})
      } else {
        if (favorites.length >= MAX_FAVORITES) {
          setLimitAlert(
            `Has alcanzado el límite máximo de ${MAX_FAVORITES} posadas favoritas. Elimina alguna de tu lista para agregar una nueva.`
          )
          return
        }

        const normalized = normalizeProperty(property)
        persistLocal([normalized, ...favorites])
        setLimitAlert(null)
        // POST /properties/{id}/favorite (+3.0 pts en Motor Cognitivo)
        toggleFavoriteApi(id, false).catch(() => {})
      }
    },
    [favorites]
  )

  const removeFavorite = useCallback(
    (id: string) => {
      const updated = favorites.filter((item) => (item.property_id || item.id) !== id)
      persistLocal(updated)
      setLimitAlert(null)
      toggleFavoriteApi(id, true).catch(() => {})
    },
    [favorites]
  )

  const clearFavorites = useCallback(() => {
    const idsToRemove = favorites.map((item) => item.property_id || item.id).filter(Boolean)
    persistLocal([])
    setLimitAlert(null)
    // Eliminar en el backend cada favorito guardado
    Promise.allSettled(idsToRemove.map((id) => toggleFavoriteApi(id, true)))
  }, [favorites])

  const dismissLimitAlert = useCallback(() => setLimitAlert(null), [])

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        loadingFavorites,
        isFavorite,
        toggleFavorite,
        removeFavorite,
        clearFavorites,
        limitAlert,
        dismissLimitAlert,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  )
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext)
  if (!ctx) {
    throw new Error("useFavorites debe usarse dentro de FavoritesProvider")
  }
  return ctx
}