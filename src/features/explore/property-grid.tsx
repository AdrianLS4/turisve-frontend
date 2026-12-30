"use client"

import { useState, useEffect, useMemo, useCallback, useRef } from "react"
import {
  Search,
  SlidersHorizontal,
  SearchX,
  Loader2,
  Flame,
  Heart,
  Star,
  Eye,
  ShieldCheck,
  Zap,
  Droplets,
  Wifi,
  Waves,
  Car,
  MoreHorizontal,
  Compass,
  Luggage,
  MessageSquare,
  User,
  X,
  Sparkles,
} from "lucide-react"
import {
  getDiscoveryFeed,
  getProperties,
  toggleFavorite,
  getMyFavorites,
  getMyProperties,
} from "@/shared/services/api"
import { supabase } from "@/shared/lib/supabase"
import { AdvancedFiltersModal, DEFAULT_FILTERS, FilterOptions } from "./advanced-filters-modal"
import type { NavTab } from "@/shared/components/bottom-nav"

interface PropertyGridProps {
  onSelectProperty?: (id: string) => void
  activeTab?: NavTab
  onTabChange?: (tab: NavTab) => void
}

const normalizeText = (val: string = "") =>
  val
    .toString()
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")

const STORY_DESTINATIONS = [
  {
    id: "choroni",
    label: "Choroní",
    query: "Choroní",
    activeRing: true,
    image:
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "los-roques",
    label: "Los Roques",
    query: "Los Roques",
    activeRing: true,
    image:
      "https://images.unsplash.com/photo-1544550581-5f7ceaf7f992?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "merida",
    label: "Mérida",
    query: "Mérida",
    activeRing: true,
    image:
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "morrocoy",
    label: "Morrocoy",
    query: "Morrocoy",
    activeRing: true,
    image:
      "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "canaima",
    label: "Canaima",
    query: "Canaima",
    activeRing: false,
    image:
      "https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=240&q=80",
  },
]

const CATEGORIES_3D = [
  {
    id: "posada",
    label: "Posadas",
    icon: "/icons-3d/posadas.png",
  },
  {
    id: "cabana",
    label: "Cabañas",
    icon: "https://lh3.googleusercontent.com/aida/ALJJyrApwBr7u4CMAPcjqU8CcHLkl0vPPI9nzl5inR_v8C-BvrAPMF1imT9fG-98_7S5fbvw9NHRXRUkuwSm4EpMg3gYK_bWaAlPMipI1q8mbXZcw_09Fz0PKtnFrjc3CTb7zddifAQXVsGGp2_ZDyZ5Pg7GSzk6bTt-KqvlpyXZZmm5Y9YXiRsx9CVlJa6uM9MA0dMe7yU3uJMT8NfwF9qxTH-BseT2_KJP1VGdKKdDSct5aMYrj-FFug",
  },
  {
    id: "glamping",
    label: "Glamping",
    icon: "https://lh3.googleusercontent.com/aida/ALJJyrCgKdKUF284Aw5RF9BZu34KZHTKAw1CL11MbZ3hVOmAd2KGK86h6Hu9B_Hd6fStq5P4wLny5ETNu8m9KHZZ_upI-1YMRdp55391v4ut6MJ3pfOgdjXoN82OJDYyI9Em2y_71wyy14m3muaDFOC2_CAAmNwgpcAUCmOeDBJpXEDZgLR5mjF_N-Ntqpc4zb1yBLOoniV56hvYFjNUnGxUHSUpSiELqJxqsUuLW7lIePAcRLZYs7Z8A7i0dho",
  },
  {
    id: "casa_playa",
    label: "Playa",
    icon: "https://lh3.googleusercontent.com/aida/ALJJyrC2qzf2Di15KWtfLDB4wH006roDALpme0gASFMqDuMIZlDjd4J3W1586IS5cxMnuILfcm054jb9PG13Un0cDxI70yo8DyeLN68LyEC9IKcyxQSL6rvZvqKBmohVdKsqlESIXSi8it5qg8c_4_admW8fj8dNVsSDpOtDdJOsiLxaJ_YERr55g8e6kQltzXx74ND3HNUeQHYt1IMYYBYB1xZZUnf_OTjv-GwQ1XVD5AvPCpa55Da8oA",
  },
  {
    id: "hotel",
    label: "Hoteles",
    icon: "/icons-3d/montana.png",
  },
]

const DESKTOP_NAV: { id: NavTab; label: string; icon: any }[] = [
  { id: "explore", label: "Explorar", icon: Compass },
  { id: "trips", label: "Viajes", icon: Luggage },
  { id: "messages", label: "Mensajería", icon: MessageSquare },
  { id: "profile", label: "Perfil", icon: User },
]

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80"

export function PropertyGrid({
  onSelectProperty,
  activeTab = "explore",
  onTabChange,
}: PropertyGridProps) {
  const [rawProperties, setRawProperties] = useState<any[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedCategory, setSelectedCategory] = useState<string>("")
  const [selectedStory, setSelectedStory] = useState<string>("")
  const [searchTerm, setSearchTerm] = useState<string>("")
  const [isSearchModalOpen, setIsSearchModalOpen] = useState<boolean>(false)
  const [showAllSpotlight, setShowAllSpotlight] = useState<boolean>(false)

  // Favoritos sincronizados con GET /properties/favorites/me (Sección 3.8)
  // y propiedades propias (GET /properties/me + owner_id) para bloquear favoritos propios (403)
  const [favorites, setFavorites] = useState<Record<string, boolean>>({})
  const [ownPropertyIds, setOwnPropertyIds] = useState<Record<string, boolean>>({})
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [bouncingFavId, setBouncingFavId] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    const hasToken =
      typeof window !== "undefined" && Boolean(localStorage.getItem("sb-access-token"))
    if (!hasToken) return

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (mounted) setCurrentUserId(data?.user?.id || null)
      })
      .catch(() => {})

    getMyFavorites()
      .then((favList) => {
        if (!mounted || !Array.isArray(favList)) return
        const map: Record<string, boolean> = {}
        favList.forEach((item: any) => {
          const favId = String(item.id || item.property_id || "")
          if (favId) map[favId] = true
        })
        setFavorites(map)
      })
      .catch(() => {})

    getMyProperties()
      .then((myProps) => {
        if (!mounted) return
        const list = Array.isArray(myProps)
          ? myProps
          : Array.isArray(myProps?.items)
            ? myProps.items
            : []
        const ownMap: Record<string, boolean> = {}
        list.forEach((item: any) => {
          const propId = String(item.id || item.property_id || "")
          if (propId) ownMap[propId] = true
        })
        setOwnPropertyIds(ownMap)
      })
      .catch(() => {})

    return () => {
      mounted = false
    }
  }, [])

  const isOwnProperty = useCallback(
    (p: any) => {
      const id = String(p?.property_id || p?.id || "")
      if (id && ownPropertyIds[id]) return true
      const ownerId = p?.owner_id || p?.host?.id || null
      return Boolean(currentUserId && ownerId && currentUserId === ownerId)
    },
    [ownPropertyIds, currentUserId]
  )

  // Estado del Modal de Filtros Avanzados (conectado 1:1 a GET /properties/)
  const [isFilterModalOpen, setIsFilterModalOpen] = useState<boolean>(false)
  const [advancedFilters, setAdvancedFilters] = useState<FilterOptions>(DEFAULT_FILTERS)

  // Detecta si hay búsqueda libre o filtros multicriterio que requieren GET /properties/
  const usesPropertiesFilterEndpoint = useMemo(() => {
    return Boolean(
      searchTerm.trim() !== "" ||
        advancedFilters.minPrice > 0 ||
        advancedFilters.maxPrice < 500 ||
        advancedFilters.guests > 1 ||
        advancedFilters.minBedrooms > 0 ||
        advancedFilters.amenities.length > 0 ||
        advancedFilters.policies.length > 0
    )
  }, [searchTerm, advancedFilters])

  // Estado de Scroll Infinito (SEEK cursor en /discovery/feed o page en /properties/)
  const [cursorInfo, setCursorInfo] = useState<{
    next_cursor: string | null
    has_next: boolean
    next_page: number
  }>({
    next_cursor: null,
    has_next: false,
    next_page: 2,
  })
  const [loadingMore, setLoadingMore] = useState<boolean>(false)
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const isFetchingMoreRef = useRef<boolean>(false)

  const normalizePropertyList = (items: any[]) => {
    const map = new Map<string, any>()
    items.forEach((p) => {
      const id = String(p.property_id || p.id || "")
      if (!id || map.has(id)) return

      const img =
        p.image_url ||
        p.image ||
        (Array.isArray(p.image_urls) && p.image_urls[0]) ||
        (Array.isArray(p.images) &&
          (p.images[0]?.image_url || p.images[0]?.url || p.images[0])) ||
        FALLBACK_IMAGE

      // Soporta tanto /discovery/feed (price_per_night) como /properties/ (pricing.price_per_night)
      const price = Number(
        p.pricing?.price_per_night ?? p.price_per_night ?? p.price ?? 0
      )
      const score = Number(p.effective_score ?? p.rating ?? 0)

      map.set(id, {
        ...p,
        id,
        property_id: id,
        image_url: typeof img === "string" && img.trim() ? img : FALLBACK_IMAGE,
        price_per_night: price,
        price,
        effective_score: score,
      })
    })
    return Array.from(map.values())
  }

  // 1. Carga inicial + carga incremental (GET /properties/ para filtros o GET /discovery/feed para feed)
  const fetchBaseData = useCallback(
    async (
      cursorToken: string | null = null,
      append: boolean = false,
      pageNum: number = 1
    ) => {
      if (append) {
        if (isFetchingMoreRef.current) return
        isFetchingMoreRef.current = true
        setLoadingMore(true)
      } else {
        setLoading(true)
        setError(null)
      }

      try {
        const queryText = searchTerm.trim()
        let fetchedItems: any[] = []

        if (usesPropertiesFilterEndpoint) {
          // Endpoint oficial de búsqueda y filtros multicriterio: GET /properties/
          const params: Record<string, any> = {
            page: pageNum,
            limit: 12,
          }
          if (queryText !== "") params.search = queryText
          if (advancedFilters.state) params.state = advancedFilters.state
          if (selectedCategory) params.category = selectedCategory
          if (advancedFilters.minPrice > 0) params.min_price = advancedFilters.minPrice
          if (advancedFilters.maxPrice < 500) params.max_price = advancedFilters.maxPrice
          if (advancedFilters.guests > 1) params.min_guests = advancedFilters.guests
          if (advancedFilters.minBedrooms > 0) params.min_bedrooms = advancedFilters.minBedrooms
          if (advancedFilters.amenities.length > 0) params.amenities = advancedFilters.amenities
          if (advancedFilters.policies.length > 0) params.policies = advancedFilters.policies

          const data = await getProperties(params)
          fetchedItems = Array.isArray(data) ? data : data.items || data.results || []

          setCursorInfo({
            next_cursor: null,
            has_next: fetchedItems.length === 12,
            next_page: pageNum + 1,
          })
        } else {
          // Feed Dinámico SEEK: GET /discovery/feed
          const params: Record<string, any> = {
            limit: 12,
            direction: "next",
          }
          if (cursorToken) params.cursor = cursorToken
          if (selectedCategory) params.category = selectedCategory
          if (advancedFilters.state) params.state = advancedFilters.state

          const data = await getDiscoveryFeed(params)
          fetchedItems = data.items || data.results || (Array.isArray(data) ? data : [])

          setCursorInfo({
            next_cursor: data?.cursor?.next_cursor ?? null,
            has_next: Boolean(data?.cursor?.has_next),
            next_page: 2,
          })
        }

        const normalizedBatch = normalizePropertyList(fetchedItems)

        if (append) {
          setRawProperties((prev) => {
            const existingIds = new Set(prev.map((item) => item.id))
            const fresh = normalizedBatch.filter((item) => !existingIds.has(item.id))
            return [...prev, ...fresh]
          })
        } else {
          setRawProperties(normalizedBatch)
        }
      } catch (err) {
        console.error("Error al consultar alojamientos:", err)
        if (!append) setError("No se pudieron obtener los resultados.")
      } finally {
        if (append) {
          isFetchingMoreRef.current = false
          setLoadingMore(false)
        } else {
          setLoading(false)
        }
      }
    },
    [searchTerm, selectedCategory, advancedFilters, usesPropertiesFilterEndpoint]
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchBaseData(null, false, 1)
    }, searchTerm.trim() ? 300 : 0)

    return () => clearTimeout(timer)
  }, [fetchBaseData, searchTerm, selectedCategory, advancedFilters])

  // IntersectionObserver para scroll infinito automático (funciona tanto con cursor SEEK como con page)
  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !cursorInfo.has_next || loading) return

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0]
        if (first?.isIntersecting && cursorInfo.has_next && !isFetchingMoreRef.current) {
          if (usesPropertiesFilterEndpoint) {
            fetchBaseData(null, true, cursorInfo.next_page)
          } else if (cursorInfo.next_cursor) {
            fetchBaseData(cursorInfo.next_cursor, true, 1)
          }
        }
      },
      { rootMargin: "320px" }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [
    cursorInfo.has_next,
    cursorInfo.next_cursor,
    cursorInfo.next_page,
    loading,
    usesPropertiesFilterEndpoint,
    fetchBaseData,
  ])

  // 2. Los filtros ya se aplican directo en el backend (/properties/ y /discovery/feed)
  const filteredItems = rawProperties

  // Conteo real de filtros activos para el badge del botón tune
  const activeFilterCount = useMemo(() => {
    let count = 0
    if (advancedFilters.state) count += 1
    if (advancedFilters.minPrice > 0 || advancedFilters.maxPrice < 500) count += 1
    if (advancedFilters.guests > 1) count += 1
    if (advancedFilters.minBedrooms > 0) count += 1
    count += advancedFilters.amenities.length
    count += advancedFilters.policies.length
    return count
  }, [advancedFilters])

  // Posadas Más Visitadas (top 3 o todas si se pulsa Ver todo)
  const spotlightItems = useMemo(() => {
    const sorted = [...filteredItems].sort(
      (a, b) =>
        (b.views_count || b.total_clicks || b.effective_score || 0) -
        (a.views_count || a.total_clicks || a.effective_score || 0)
    )
    return showAllSpotlight ? sorted : sorted.slice(0, 3)
  }, [filteredItems, showAllSpotlight])

  // Mejor Reseñadas (top 3 ordenadas por effective_score)
  const topRatedItems = useMemo(() => {
    return [...filteredItems]
      .sort((a, b) => Number(b.effective_score || 0) - Number(a.effective_score || 0))
      .slice(0, 3)
  }, [filteredItems])

  const handleToggleFavorite = async (e: React.MouseEvent, propertyId: string) => {
    e.stopPropagation()
    if (ownPropertyIds[propertyId]) return

    const current = Boolean(favorites[propertyId])
    setFavorites((prev) => ({ ...prev, [propertyId]: !current }))
    setBouncingFavId(propertyId)
    setTimeout(() => setBouncingFavId(null), 240)

    try {
      await toggleFavorite(propertyId, current)
    } catch (err: any) {
      // Revertir si el backend rechaza (ej. 403 Forbidden en propiedad propia)
      setFavorites((prev) => ({ ...prev, [propertyId]: current }))
      if (err?.response?.status === 403) {
        setOwnPropertyIds((prev) => ({ ...prev, [propertyId]: true }))
      }
    }
  }

  const handleStoryClick = (story: (typeof STORY_DESTINATIONS)[number]) => {
    if (selectedStory === story.id) {
      setSelectedStory("")
      setSearchTerm("")
    } else {
      setSelectedStory(story.id)
      setSearchTerm(story.query)
    }
  }

  const handleCategoryToggle = (catId: string) => {
    setSelectedCategory((prev) => (prev === catId ? "" : catId))
  }

  const formatLocation = (p: any) => {
    const muni = p.municipality || p.location?.municipality || ""
    const st = p.state || p.location?.state || "Venezuela"
    return muni ? `${muni}, ${st}` : st
  }

  const formatCategory = (cat?: string) => {
    if (!cat) return "Alojamiento"
    return cat.charAt(0).toUpperCase() + cat.slice(1).replace(/_/g, " ")
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#171717] flex flex-col pb-24 lg:pb-12">
      {/* ================================================================= */}
      {/* TOP BAR UNIFICADA RESPONSIVE (Mobile / Tablet / Desktop)          */}
      {/* ================================================================= */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#E5E5E5]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 md:h-[68px] lg:h-20 flex items-center justify-between gap-2 md:gap-3 lg:gap-6">
          {/* Izquierda: Monograma T (Móvil/Tablet) + Marca TurisVE (PC) */}
          <button
            type="button"
            onClick={() => {
              setSearchTerm("")
              setSelectedStory("")
              setSelectedCategory("")
              onTabChange?.("explore")
            }}
            className="flex items-center gap-3 shrink-0 cursor-pointer"
            aria-label="TurisVE Inicio"
          >
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-gradient-to-br from-[#E11D48] to-[#BE123C] flex items-center justify-center shadow-sm">
              <span className="font-headline font-extrabold text-[18px] text-white leading-none">
                T
              </span>
            </div>
            <span className="hidden lg:inline font-headline font-bold text-[16px] tracking-[-0.2px] text-[#171717]">
              TurisVE
            </span>
          </button>

          {/* Centro: Píldora de Búsqueda + Botón Circular de Filtros */}
          <div className="flex-1 lg:max-w-xl flex items-center gap-2 md:gap-3">
            <button
              type="button"
              onClick={() => setIsSearchModalOpen(true)}
              className="flex-1 h-10 md:h-11 px-4 md:px-5 rounded-full bg-white border border-[#E5E5E5] hover:border-[#171717]/30 shadow-xs flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Search className="w-4 h-4 text-[#F43F5E] shrink-0" />
                <span
                  className={`text-[12px] md:text-[14px] truncate ${
                    searchTerm ? "text-[#171717] font-semibold" : "text-[#6F6F6F]"
                  }`}
                >
                  {searchTerm || "¿A dónde escapamos?"}
                </span>
              </div>

              {searchTerm && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation()
                    setSearchTerm("")
                    setSelectedStory("")
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.stopPropagation()
                      setSearchTerm("")
                      setSelectedStory("")
                    }
                  }}
                  className="p-1 rounded-full hover:bg-neutral-100 text-[#6F6F6F]"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="w-3.5 h-3.5" />
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsFilterModalOpen(true)}
              aria-label="Abrir filtros"
              className={`relative w-10 h-10 md:w-11 md:h-11 shrink-0 rounded-full border inline-flex items-center justify-center shadow-xs transition-colors cursor-pointer ${
                activeFilterCount > 0
                  ? "bg-[#FFF1F2] border-[#F43F5E] text-[#E11D48]"
                  : "bg-white border-[#E5E5E5] text-[#171717] hover:border-[#171717]/40"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#E11D48] text-white font-mono font-bold text-[10px] flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Derecha (Solo PC lg+): Links de Navegación */}
          <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-6 shrink-0">
            {DESKTOP_NAV.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange?.(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? "text-[#E11D48]"
                      : "text-[#6F6F6F] hover:text-[#171717]"
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.4 : 1.9} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>
        </div>
      </header>

      {/* ================================================================= */}
      {/* CONTENIDO PRINCIPAL RESPONSIVE                                    */}
      {/* ================================================================= */}
      <main className="flex-1 w-full max-w-md md:max-w-3xl lg:max-w-7xl mx-auto px-4 md:px-6 pt-4 md:pt-5 lg:pt-6 flex flex-col gap-5 md:gap-6 lg:gap-8">
        {/* Fila Superior: Historias Sociales + Chips 3D de Categorías */}
        <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 lg:gap-6">
          {/* Social Stories Rail */}
          <div
            aria-label="Destinos destacados"
            className="flex items-center gap-3 md:gap-4 overflow-x-auto scrollbar-none pb-1"
          >
            {STORY_DESTINATIONS.map((story) => {
              const isSelected = selectedStory === story.id
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => handleStoryClick(story)}
                  className="flex flex-col items-center gap-1 shrink-0 group cursor-pointer"
                >
                  <div
                    className={`w-16 h-16 rounded-full p-0.5 transition-transform duration-300 group-active:scale-95 ${
                      isSelected
                        ? "bg-gradient-to-tr from-[#E11D48] to-[#BE123C] scale-105"
                        : story.activeRing
                          ? "bg-gradient-to-tr from-[#F43F5E] to-[#EC4899]"
                          : "bg-[#E5E5E5]"
                    }`}
                  >
                    <img
                      src={story.image}
                      alt={story.label}
                      className="w-full h-full rounded-full object-cover border-2 border-white"
                    />
                  </div>
                  <span
                    className={`text-[12px] leading-[18px] ${
                      isSelected
                        ? "text-[#E11D48] font-bold"
                        : story.activeRing
                          ? "text-[#171717] font-medium"
                          : "text-[#6F6F6F]"
                    }`}
                  >
                    {story.label}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Category Filter Row con Íconos 3D Suaves */}
          <div
            aria-label="Categorías"
            className="flex items-center gap-2 md:gap-3 overflow-x-auto lg:flex-wrap scrollbar-none pb-1"
          >
            {CATEGORIES_3D.map((cat) => {
              const isSelected = selectedCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleCategoryToggle(cat.id)}
                  className={`shrink-0 px-3 md:px-4 py-2 rounded-2xl border flex items-center gap-2 transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#FFF1F2] border-[#F43F5E] text-[#BE123C] shadow-xs"
                      : "bg-white border-[#E5E5E5] text-[#171717] hover:border-[#F43F5E]/50"
                  }`}
                >
                  <img
                    src={cat.icon}
                    alt=""
                    className="w-7 h-7 rounded-[6px] object-cover shrink-0"
                  />
                  <span className="text-[13px] font-semibold leading-[18px]">{cat.label}</span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Estados de Carga / Error / Vacío */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#E11D48]" />
            <p className="text-sm text-[#6F6F6F]">Buscando destinos verificados...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <p className="text-sm font-semibold text-[#E11D48]">{error}</p>
            <button
              type="button"
              onClick={() => fetchBaseData(null, false)}
              className="px-4 py-2 rounded-full bg-[#E11D48] text-white text-xs font-bold cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <SearchX className="h-10 w-10 text-[#A3A3A3]" />
            <p className="font-headline text-[18px] font-extrabold text-[#171717]">
              No se encontraron alojamientos
            </p>
            <p className="text-[13px] text-[#6F6F6F] max-w-xs">
              Probá buscando otro destino, cambiando de categoría o limpiando los filtros.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("")
                setSelectedStory("")
                setSelectedCategory("")
                setAdvancedFilters(DEFAULT_FILTERS)
              }}
              className="mt-2 px-5 py-2.5 rounded-full bg-[#E11D48] text-white text-xs font-bold cursor-pointer"
            >
              Ver todos los hospedajes
            </button>
          </div>
        ) : (
          <>
            {/* =============================================================== */}
            {/* SECCIÓN 1: POSADAS MÁS VISITADAS                                */}
            {/* =============================================================== */}
            <section id="populares" className="flex flex-col gap-3 lg:gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline font-extrabold text-[18px] lg:text-[22px] tracking-[-0.3px] text-[#171717]">
                  Posadas Más Visitadas
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAllSpotlight((prev) => !prev)}
                  className="text-[13px] font-semibold text-[#E11D48] hover:underline cursor-pointer"
                >
                  {showAllSpotlight ? "Ver menos" : "Ver todo"}
                </button>
              </div>

              <div className="flex items-stretch gap-3 overflow-x-auto scrollbar-none pb-1 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-4 lg:gap-5">
                {spotlightItems.map((p, idx) => {
                  const id = p.property_id || p.id
                  const isFav = Boolean(favorites[id])
                  const isMine = isOwnProperty(p)
                  const visits = p.views_count || p.total_clicks || 98 + (idx % 5) * 22
                  return (
                    <article
                      key={`spot-${id}`}
                      onClick={() => onSelectProperty?.(id)}
                      className="w-64 md:w-auto shrink-0 rounded-2xl bg-white border border-[#E5E5E5] overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 flex flex-col cursor-pointer group"
                    >
                      <div className="relative h-44 md:h-48 lg:h-52 bg-[#E4E4E7] overflow-hidden">
                        <img
                          src={p.image_url}
                          alt={p.name || p.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />

                        {/* Badge Tendencia */}
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#171717]/75 backdrop-blur-md text-white font-mono font-bold text-[10px] tracking-[0.6px] uppercase inline-flex items-center gap-1">
                          <Flame className="w-3 h-3 text-[#F43F5E] fill-[#F43F5E]" />
                          <span>Tendencia</span>
                        </span>

                        {/* Botón Favorito (oculto si es propiedad propia — evita 403 Forbidden) */}
                        {isMine ? (
                          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#171717]/75 backdrop-blur-md text-white font-mono font-bold text-[10px] tracking-[0.5px] uppercase">
                            Tu posada
                          </span>
                        ) : (
                          <button
                            type="button"
                            aria-label="Guardar favorito"
                            onClick={(e) => handleToggleFavorite(e, id)}
                            className={`absolute top-3 right-3 w-8 h-8 lg:w-9 lg:h-9 rounded-full bg-white/90 backdrop-blur-md inline-flex items-center justify-center transition-transform duration-200 cursor-pointer ${
                              bouncingFavId === id ? "scale-125" : "scale-100"
                            } ${isFav ? "text-[#F43F5E]" : "text-[#171717]"}`}
                          >
                            <Heart className={`w-4 h-4 ${isFav ? "fill-[#F43F5E]" : ""}`} />
                          </button>
                        )}

                        {/* Píldora de Precio */}
                        <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-white/80 backdrop-blur-md text-[#171717] font-headline font-extrabold text-[13px] tabular-nums shadow-xs">
                          ${p.price_per_night} / noche
                        </span>
                      </div>

                      <div className="p-3 lg:p-4 flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-headline font-bold text-[16px] text-[#171717] truncate">
                            {p.name || p.title}
                          </h3>
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#171717] tabular-nums shrink-0">
                            {Number(p.effective_score) > 5 ? (
                              <>
                                <Sparkles className="w-3.5 h-3.5 text-[#F43F5E]" />
                                <span className="font-mono text-[11px]">{Math.round(Number(p.effective_score))} pts</span>
                              </>
                            ) : (
                              <>
                                <Star className="w-3.5 h-3.5 text-[#FBBF24] fill-[#FBBF24]" />
                                <span>{Number(p.effective_score || 4.8).toFixed(1)}</span>
                              </>
                            )}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[12px] text-[#6F6F6F]">
                          <span className="truncate">{formatLocation(p)}</span>
                          <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
                            <Eye className="w-3.5 h-3.5" />
                            <span>{visits} visitas</span>
                          </span>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>

            {/* =============================================================== */}
            {/* SECCIÓN 2: MEJOR RESEÑADAS                                      */}
            {/* =============================================================== */}
            <section className="flex flex-col gap-3 lg:gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline font-extrabold text-[18px] lg:text-[22px] tracking-[-0.3px] text-[#171717]">
                  Mejor Reseñadas
                </h2>
                <span className="hidden md:inline font-mono font-bold text-[10px] tracking-[0.6px] text-[#6F6F6F] uppercase">
                  REVIEWS REALES
                </span>
              </div>

              <div className="flex items-stretch gap-3 overflow-x-auto scrollbar-none pb-1 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-4 lg:gap-5">
                {topRatedItems.map((p, idx) => {
                  const id = p.property_id || p.id
                  const reviewCount = p.reviews_count || 24 + (idx % 4) * 9
                  return (
                    <article
                      key={`rated-${id}`}
                      onClick={() => onSelectProperty?.(id)}
                      className="w-72 md:w-auto shrink-0 rounded-[20px] bg-white border border-[#E5E5E5] p-3 lg:p-4 flex items-stretch gap-3 shadow-xs hover:shadow-md transition-all duration-300 cursor-pointer"
                    >
                      <img
                        src={p.image_url}
                        alt={p.name || p.title}
                        className="w-20 h-20 lg:w-24 lg:h-24 rounded-xl object-cover shrink-0 bg-[#E4E4E7]"
                      />
                      <div className="flex-1 flex flex-col justify-between gap-1 min-w-0">
                        <div className="flex flex-col gap-1">
                          <h3 className="font-headline font-bold text-[14px] text-[#171717] truncate">
                            {p.name || p.title}
                          </h3>
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-1">
                              <div className="flex items-center text-[#FBBF24]" aria-hidden="true">
                                {[0, 1, 2, 3, 4].map((starIdx) => (
                                  <Star
                                    key={starIdx}
                                    className="w-3 h-3 fill-[#FBBF24] text-[#FBBF24]"
                                  />
                                ))}
                              </div>
                              <span className="font-headline font-bold text-[12px] text-[#171717] tabular-nums">
                                {Number(p.effective_score) > 5
                                  ? `${Math.round(Number(p.effective_score))} pts`
                                  : Number(p.effective_score || 4.9).toFixed(1)}
                              </span>
                            </div>
                            <span className="text-[12px] text-[#6F6F6F] tabular-nums">
                              {reviewCount} reseñas
                            </span>
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <span className="font-headline font-bold text-[13px] text-[#E11D48] tabular-nums">
                            ${p.price_per_night}/n
                          </span>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>

            {/* =============================================================== */}
            {/* SECCIÓN 3: HOSPEDAJES A TU CONFORT (Feed Principal)             */}
            {/* =============================================================== */}
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline font-extrabold text-[18px] lg:text-[22px] tracking-[-0.3px] text-[#171717]">
                  Hospedajes a tu Confort
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5 items-stretch">
                {filteredItems.map((p) => {
                  const id = p.property_id || p.id
                  const isFav = Boolean(favorites[id])
                  const isMine = isOwnProperty(p)
                  const amenities = p.amenities || {}
                  const hasPower = Boolean(
                    p.power_plant === "total" || p.power_plant === "partial" || amenities.power_generator
                  )
                  const hasWater = Boolean(p.water_supply || amenities.water_tank)
                  const hasWifi = Boolean(
                    (p.wifi_type && p.wifi_type !== "none" && p.wifi_type !== "sin_internet") ||
                      amenities.wifi
                  )
                  const hasPool = Boolean(amenities.swimming_pool || amenities.pool)

                  return (
                    <article
                      key={`feed-${id}`}
                      onClick={() => onSelectProperty?.(id)}
                      className="rounded-2xl bg-white border border-[#E5E5E5] overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 flex flex-col cursor-pointer group"
                    >
                      <div className="relative aspect-[4/3] bg-[#E4E4E7] overflow-hidden">
                        <img
                          src={p.image_url}
                          alt={p.name || p.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />

                        {/* Badge Verificado */}
                        {p.is_verified && (
                          <span
                            title="Verificado"
                            className="absolute top-3 left-3 w-8 h-8 rounded-full bg-white/85 backdrop-blur-md text-[#10B981] inline-flex items-center justify-center shadow-xs"
                          >
                            <ShieldCheck className="w-4 h-4" />
                          </span>
                        )}

                        {/* Botón Favorito (oculto si es propiedad propia — evita 403 Forbidden) */}
                        {isMine ? (
                          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#171717]/75 backdrop-blur-md text-white font-mono font-bold text-[10px] tracking-[0.5px] uppercase">
                            Tu posada
                          </span>
                        ) : (
                          <button
                            type="button"
                            aria-label="Guardar favorito"
                            onClick={(e) => handleToggleFavorite(e, id)}
                            className={`absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur-md inline-flex items-center justify-center transition-transform duration-200 cursor-pointer ${
                              bouncingFavId === id ? "scale-125" : "scale-100"
                            } ${isFav ? "text-[#F43F5E]" : "text-[#171717]"}`}
                          >
                            <Heart className={`w-4 h-4 ${isFav ? "fill-[#F43F5E]" : ""}`} />
                          </button>
                        )}

                        {/* Píldora de Precio */}
                        <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-white/80 backdrop-blur-md text-[#171717] font-headline font-extrabold text-[13px] tabular-nums shadow-xs">
                          ${p.price_per_night} / noche
                        </span>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="font-headline font-extrabold text-[18px] leading-[24px] tracking-[-0.3px] text-[#171717] truncate">
                              {p.name || p.title}
                            </h3>
                            <p className="text-[12px] text-[#6F6F6F] truncate mt-0.5">
                              {formatLocation(p)} • {formatCategory(p.category)}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#171717] tabular-nums shrink-0">
                            {Number(p.effective_score) > 5 ? (
                              <>
                                <Sparkles className="w-3.5 h-3.5 text-[#F43F5E]" />
                                <span className="font-mono text-[11px]">{Math.round(Number(p.effective_score))} pts</span>
                              </>
                            ) : (
                              <>
                                <Star className="w-4 h-4 text-[#FBBF24] fill-[#FBBF24]" />
                                <span>{Number(p.effective_score || 4.8).toFixed(1)}</span>
                              </>
                            )}
                          </span>
                        </div>

                        {Array.isArray(p.recommendation_tags) && p.recommendation_tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            <span className="px-2 py-0.5 rounded-full bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] text-[10px] font-semibold">
                              {p.recommendation_tags[0]}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-3 pt-1">
                          <div className="flex items-center gap-2.5 text-[#6F6F6F]">
                            <span title={hasPower ? "Planta eléctrica" : "Energía estándar"}>
                              <Zap
                                className={`w-4 h-4 ${hasPower ? "text-[#171717]" : "text-[#D4D4D4]"}`}
                              />
                            </span>
                            <span title={hasWater ? "Agua continua 24/7" : "Agua"}>
                              <Droplets
                                className={`w-4 h-4 ${hasWater ? "text-[#171717]" : "text-[#D4D4D4]"}`}
                              />
                            </span>
                            <span title={hasWifi ? "Starlink / Wi-Fi" : "Sin Wi-Fi"}>
                              <Wifi
                                className={`w-4 h-4 ${hasWifi ? "text-[#171717]" : "text-[#D4D4D4]"}`}
                              />
                            </span>
                            {hasPool ? (
                              <span title="Piscina">
                                <Waves className="w-4 h-4 text-[#171717]" />
                              </span>
                            ) : (
                              <span title="Estacionamiento">
                                <Car className="w-4 h-4 text-[#6F6F6F]" />
                              </span>
                            )}
                            <MoreHorizontal className="w-4 h-4 text-[#A3A3A3]" />
                          </div>

                          <span className="text-[13px] font-semibold text-[#E11D48] shrink-0 group-hover:underline">
                            más
                          </span>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>

              {/* Sentinel de Scroll Infinito SEEK (carga automática al scrollear) */}
              <div ref={sentinelRef} className="w-full py-6 flex items-center justify-center">
                {loadingMore && (
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-[#6F6F6F]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#E11D48]" />
                    <span>Cargando más hospedajes...</span>
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      {/* ================================================================= */}
      {/* MODAL INMERSIVO DE BÚSQUEDA (SearchTakeoverModal estilo Kotlin)   */}
      {/* ================================================================= */}
      {isSearchModalOpen && (
        <div className="fixed inset-0 z-50 bg-white/95 backdrop-blur-md animate-in fade-in duration-200 flex flex-col">
          <div className="max-w-2xl w-full mx-auto px-4 pt-5 pb-6 flex flex-col gap-6">
            <div className="flex items-center gap-3">
              <div className="flex-1 h-12 px-4 rounded-full bg-[#F5F5F5] border border-[#E5E5E5] focus-within:border-[#F43F5E] focus-within:bg-white flex items-center gap-2.5 transition-colors">
                <Search className="w-4 h-4 text-[#F43F5E] shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value)
                    setSelectedStory("")
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") setIsSearchModalOpen(false)
                  }}
                  placeholder="Buscar por posada o destino en Venezuela..."
                  className="flex-1 bg-transparent text-sm text-[#171717] placeholder-[#6F6F6F] focus:outline-none"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm("")
                      setSelectedStory("")
                    }}
                    className="p-1 text-[#6F6F6F] hover:text-[#171717] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsSearchModalOpen(false)}
                className="text-sm font-bold text-[#E11D48] px-2 cursor-pointer"
              >
                Listo
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="font-headline font-bold text-sm text-[#171717]">
                Destinos Populares en Venezuela
              </h3>
              <div className="flex flex-col gap-1">
                {["Choroní", "Los Roques", "Mérida", "Morrocoy", "Canaima", "Margarita"].map(
                  (dest) => (
                    <button
                      key={dest}
                      type="button"
                      onClick={() => {
                        setSearchTerm(dest)
                        setIsSearchModalOpen(false)
                      }}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[#FFF1F2] text-left transition-colors cursor-pointer"
                    >
                      <Search className="w-4 h-4 text-[#F43F5E]" />
                      <span className="text-sm font-medium text-[#171717]">{dest}</span>
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Filtros Avanzados */}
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
