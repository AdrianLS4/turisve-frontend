"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { SearchX, Loader2 } from "lucide-react"
import { getDiscoveryFeed, getProperties } from "@/services/api"
import { SearchHeader } from "./search-header"
import { PropertyCard } from "./property-card"
import { FilterBar } from "./filter-bar"
import { AdvancedFiltersModal, FilterOptions } from "./advanced-filters-modal"

interface PropertyGridProps {
  onSelectProperty?: (id: string) => void
}

const DEFAULT_FILTERS: FilterOptions = {
  state: "",
  minPrice: 0,
  maxPrice: 500,
  guests: 1,
  minBedrooms: 1,
  amenities: [],
  policies: [],
}

// Caché persistente en memoria (inmune a Fast Refresh / HMR)
const scoreCache = new Map<string, number>()

const normalizeText = (val: string = "") =>
  val
    .toString()
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")

export function PropertyGrid({ onSelectProperty }: PropertyGridProps) {
  const [rawProperties, setRawProperties] = useState<any[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedCategory, setSelectedCategory] = useState<string>("")
  const [searchTerm, setSearchTerm] = useState<string>("")

  const [isFilterModalOpen, setIsFilterModalOpen] = useState<boolean>(false)
  const [advancedFilters, setAdvancedFilters] = useState<FilterOptions>(DEFAULT_FILTERS)

  const hasActiveAdvancedFilters = Boolean(
    advancedFilters.state ||
      advancedFilters.minPrice > 0 ||
      advancedFilters.maxPrice < 500 ||
      advancedFilters.guests > 1 ||
      advancedFilters.minBedrooms > 1 ||
      advancedFilters.amenities.length > 0 ||
      advancedFilters.policies.length > 0
  )

  const fetchBaseData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const queryText = searchTerm.trim()
      let fetchedItems: any[] = []

      if (queryText !== "" || hasActiveAdvancedFilters) {
        const scorePromise =
          scoreCache.size === 0
            ? getDiscoveryFeed({ limit: 50 }).catch(() => null)
            : Promise.resolve(null)

        const params: Record<string, any> = { limit: 100 }
        if (queryText !== "") params.q = queryText
        if (selectedCategory) params.category = selectedCategory
        if (advancedFilters.state) params.state = advancedFilters.state
        if (advancedFilters.minPrice > 0) params.min_price = advancedFilters.minPrice
        if (advancedFilters.maxPrice < 500) params.max_price = advancedFilters.maxPrice
        if (advancedFilters.guests > 1) params.min_guests = advancedFilters.guests
        if (advancedFilters.minBedrooms > 1) params.min_bedrooms = advancedFilters.minBedrooms
        if (advancedFilters.amenities.length > 0) params.amenities = advancedFilters.amenities
        if (advancedFilters.policies.length > 0) params.policies = advancedFilters.policies

        const [data, feedData] = await Promise.all([getProperties(params), scorePromise])

        if (feedData) {
          const feedItems = feedData.items || feedData.results || (Array.isArray(feedData) ? feedData : [])
          feedItems.forEach((fp: any) => {
            const fid = fp.property_id || fp.id
            const fscore = fp.effective_score ?? fp.rating ?? fp.total_base_score
            if (fid && fscore !== undefined && fscore !== null) {
              scoreCache.set(String(fid), Number(fscore))
              const nameKey = `${normalizeText(fp.name || fp.title || "")}_${normalizeText(fp.state || "")}`
              if (nameKey !== "_") scoreCache.set(nameKey, Number(fscore))
            }
          })
        }

        fetchedItems = Array.isArray(data) ? data : data.items || data.results || []
      } else {
        const data = await getDiscoveryFeed({ limit: 50 })
        fetchedItems = data.items || data.results || (Array.isArray(data) ? data : [])
      }

      // Deduplicación estricta por ID y por huella de nombre + estado/municipio
      const uniqueMap = new Map<string, any>()
      const seenSignatures = new Set<string>()

      fetchedItems.forEach((p) => {
        const id = p.property_id || p.id
        if (!id || uniqueMap.has(id)) return

        const cleanName = normalizeText(p.name || p.title || "")
        const cleanLoc = normalizeText(`${p.municipality || ""}_${p.state || ""}`)
        const signature = `${cleanName}::${cleanLoc}`

        if (cleanName && seenSignatures.has(signature)) return
        if (cleanName) seenSignatures.add(signature)

        const img =
          p.image_url ||
          p.image ||
          (Array.isArray(p.images) && p.images[0]?.image_url) ||
          ""
        const price = p.price_per_night ?? p.pricing?.price_per_night ?? p.price ?? 0

        const rawScore = p.effective_score ?? p.rating ?? p.metrics?.rating ?? p.total_base_score
        const cachedScore =
          scoreCache.get(String(id)) ??
          scoreCache.get(`${cleanName}_${normalizeText(p.state || "")}`)

        const resolvedScore = rawScore !== undefined && rawScore !== null ? Number(rawScore) : cachedScore

        if (resolvedScore !== undefined && resolvedScore !== null) {
          scoreCache.set(String(id), resolvedScore)
          const nameKey = `${cleanName}_${normalizeText(p.state || "")}`
          if (nameKey !== "_") scoreCache.set(nameKey, resolvedScore)
        }

        uniqueMap.set(id, {
          ...p,
          id,
          property_id: id,
          image_url: img,
          image: img,
          price_per_night: price,
          price: price,
          effective_score: resolvedScore,
        })
      })

      setRawProperties(Array.from(uniqueMap.values()))
    } catch (err) {
      console.error("Error al consultar alojamientos:", err)
      setError("No se pudieron obtener los resultados.")
    } finally {
      setLoading(false)
    }
  }, [searchTerm, selectedCategory, advancedFilters, hasActiveAdvancedFilters])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchBaseData()
    }, searchTerm.trim() ? 300 : 0)

    return () => clearTimeout(timer)
  }, [fetchBaseData, searchTerm])

  const filteredItems = useMemo(() => {
    const cleanQuery = normalizeText(searchTerm)
    const cleanSelectedCat = normalizeText(selectedCategory)
    const cleanSelectedState = normalizeText(advancedFilters.state)

    return rawProperties.filter((p) => {
      if (cleanSelectedCat !== "") {
        const itemCategory = normalizeText(p.category || "")
        if (itemCategory !== cleanSelectedCat) return false
      }

      if (cleanQuery !== "") {
        const name = normalizeText(p.name || p.title || "")
        const category = normalizeText(p.category || "")
        const state = normalizeText(p.state || p.location?.state || "")
        const municipality = normalizeText(p.municipality || p.location?.municipality || "")
        const environment = normalizeText(p.environment_type || "")

        const matchesSearch =
          name.includes(cleanQuery) ||
          category.includes(cleanQuery) ||
          state.includes(cleanQuery) ||
          municipality.includes(cleanQuery) ||
          environment.includes(cleanQuery)

        if (!matchesSearch) return false
      }

      if (cleanSelectedState !== "") {
        const itemState = normalizeText(p.state || p.location?.state || "")
        if (!itemState.includes(cleanSelectedState) && !cleanSelectedState.includes(itemState)) {
          return false
        }
      }

      const priceVal = Number(p.price_per_night ?? p.pricing?.price_per_night ?? p.price ?? 0)
      if (priceVal < advancedFilters.minPrice || priceVal > advancedFilters.maxPrice) {
        return false
      }

      const maxGuests = p.max_guests ?? p.capacities?.max_guests ?? p.metrics?.max_guests ?? p.guests
      if (typeof maxGuests === "number" && maxGuests < advancedFilters.guests) {
        return false
      }

      const bedrooms = p.bedrooms_count ?? p.capacities?.bedrooms_count ?? p.metrics?.bedrooms_count
      if (typeof bedrooms === "number" && bedrooms < advancedFilters.minBedrooms) {
        return false
      }

      if (advancedFilters.amenities.length > 0 && p.amenities) {
        const hasAllAmenities = advancedFilters.amenities.every((key) =>
          Boolean(p.amenities[key])
        )
        if (!hasAllAmenities) return false
      }

      if (advancedFilters.policies.length > 0 && p.policies) {
        const hasAllPolicies = advancedFilters.policies.every((key) =>
          Boolean(p.policies[key])
        )
        if (!hasAllPolicies) return false
      }

      return true
    })
  }, [rawProperties, selectedCategory, searchTerm, advancedFilters])

  return (
    <div className="min-h-screen bg-neutral-50 pb-12">
      <SearchHeader
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onClearSearch={() => setSearchTerm("")}
      />

      <FilterBar
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        onOpenAdvancedFilters={() => setIsFilterModalOpen(true)}
        hasActiveAdvancedFilters={hasActiveAdvancedFilters}
      />

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-rose-500" />
          <p className="text-sm text-neutral-500">Buscando destinos...</p>
        </div>
      ) : error ? (
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-3 px-4 py-24 text-center text-rose-700">
          <p className="text-sm font-semibold">{error}</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-3 px-4 py-24 text-center">
          <SearchX className="h-10 w-10 text-neutral-400" />
          <p className="text-lg font-semibold text-neutral-800">No se encontraron alojamientos</p>
          <p className="text-sm text-neutral-500">
            Intenta buscando con otro nombre, cambiando de categoría o ajustando los filtros.
          </p>
          {(hasActiveAdvancedFilters || selectedCategory || searchTerm) && (
            <button
              type="button"
              onClick={() => {
                setAdvancedFilters(DEFAULT_FILTERS)
                setSelectedCategory("")
                setSearchTerm("")
              }}
              className="mt-2 px-4 py-2 rounded-xl bg-neutral-900 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Limpiar todos los filtros
            </button>
          )}
        </div>
      ) : (
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((p) => {
            const id = p.property_id || p.id
            return (
              <div
                key={id}
                onClick={() => onSelectProperty && onSelectProperty(id)}
                className="cursor-pointer transition-transform duration-200 hover:-translate-y-1"
              >
                <PropertyCard property={p} />
              </div>
            )
          })}
        </div>
      )}

      <AdvancedFiltersModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        filters={advancedFilters}
        onApplyFilters={setAdvancedFilters}
        onResetFilters={() => setAdvancedFilters(DEFAULT_FILTERS)}
      />
    </div>
  )
}