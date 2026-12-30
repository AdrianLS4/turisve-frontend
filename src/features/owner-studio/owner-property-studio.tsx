"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import {
  ArrowLeft,
  PauseCircle,
  PlayCircle,
  Pencil,
  Trash2,
  Eye,
  MessageCircle,
  TrendingUp,
  DollarSign,
  ShieldCheck,
  Star,
  MapPin,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  X,
  Zap,
  Droplet,
  Wifi,
  Waves,
  Wind,
  Utensils,
  Car,
  Flame,
  Loader2,
  Users,
  Bed,
  Bath,
  DoorOpen,
  Clock,
  Upload,
} from "lucide-react"
import {
  deleteProperty,
  extractApiErrorMessage,
  getPropertyReviews,
  updateProperty,
} from "@/shared/services/api"
import { uploadPropertyImage } from "@/shared/lib/storage"
import {
  computeOwnerPropertyAnalytics,
  normalizeOwnerProperty,
  type NormalizedOwnerProperty,
  type PropertyCategory,
} from "./ownerMetrics"
import {
  animateChartBarsWave,
  animateCounterElement,
  animateDeleteWarningModal,
  animateEditSavedFeedback,
  animateModalPopIn,
  animateOwnerStudioEntrance,
  animatePauseToggleEffect,
  animatePropertyDeleteExit,
} from "./ownerAnimations"

interface OwnerPropertyStudioProps {
  property: NormalizedOwnerProperty
  onBack: () => void
  onViewPublicDetail: (propertyId: string) => void
  onPropertyUpdated?: (updated: NormalizedOwnerProperty) => void
  onPropertyDeleted: (deletedId: string, deletedTitle: string) => void
}

const CATEGORY_LABELS: Record<PropertyCategory, string> = {
  posada: "Posada",
  casa_playa: "Casa de Playa",
  cabana: "Cabaña",
  glamping: "Glamping",
  hotel: "Hotel Boutique",
  apartamento: "Apartamento",
}

const VENEZUELA_STATES = [
  "Amazonas",
  "Anzoátegui",
  "Apure",
  "Aragua",
  "Barinas",
  "Bolívar",
  "Carabobo",
  "Cojedes",
  "Delta Amacuro",
  "Dependencias Federales",
  "Distrito Capital",
  "Falcón",
  "Guárico",
  "La Guaira",
  "Lara",
  "Mérida",
  "Miranda",
  "Monagas",
  "Nueva Esparta",
  "Portuguesa",
  "Sucre",
  "Táchira",
  "Trujillo",
  "Yaracuy",
  "Zulia",
]

export function OwnerPropertyStudio({
  property,
  onBack,
  onViewPublicDetail,
  onPropertyUpdated,
  onPropertyDeleted,
}: OwnerPropertyStudioProps) {
  const [current, setCurrent] = useState<NormalizedOwnerProperty>(property)
  const [reviews, setReviews] = useState<any[]>([])
  const [chartMetric, setChartMetric] = useState<"views" | "leads">("views")
  const [hoveredDay, setHoveredDay] = useState<string | null>(null)

  const [isTogglingPause, setIsTogglingPause] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [isSavingEdit, setIsSavingEdit] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)
  const [toastMsg, setToastMsg] = useState<{
    tone: "emerald" | "amber" | "rose"
    text: string
  } | null>(null)

  // Campos del formulario de edición
  const [editTitle, setEditTitle] = useState(property.title)
  const [editCategory, setEditCategory] = useState<PropertyCategory>(property.category)
  const [editState, setEditState] = useState(property.state)
  const [editMunicipality, setEditMunicipality] = useState(property.municipality)
  const [editAddress, setEditAddress] = useState(property.location.full_address)
  const [editPrice, setEditPrice] = useState(property.price_per_night)
  const [editDescription, setEditDescription] = useState(property.description)
  const [editMaxGuests, setEditMaxGuests] = useState(property.metrics.max_guests)
  const [editBedrooms, setEditBedrooms] = useState(property.metrics.bedrooms_count)
  const [editBeds, setEditBeds] = useState(property.metrics.beds_count)
  const [editBaths, setEditBaths] = useState(property.metrics.baths_count)
  const [editMinNights, setEditMinNights] = useState(property.policies.min_nights)
  const [newCoverUrl, setNewCoverUrl] = useState<string | null>(null)
  const [editAmenities, setEditAmenities] = useState({ ...property.amenities })
  const [editPolicies, setEditPolicies] = useState({
    no_smoking: Boolean(property.policies.no_smoking),
    no_parties: Boolean(property.policies.no_parties),
    pet_friendly: Boolean(property.policies.pet_friendly),
  })

  // Refs para anime.js
  const studioRootRef = useRef<HTMLDivElement | null>(null)
  const heroCardRef = useRef<HTMLDivElement | null>(null)
  const pauseBtnRef = useRef<HTMLButtonElement | null>(null)
  const statusBadgeRef = useRef<HTMLDivElement | null>(null)
  const statusRingRef = useRef<HTMLSpanElement | null>(null)
  const chartContainerRef = useRef<HTMLDivElement | null>(null)
  const toastRef = useRef<HTMLDivElement | null>(null)
  const titleHeadingRef = useRef<HTMLHeadingElement | null>(null)
  const priceDisplayRef = useRef<HTMLSpanElement | null>(null)
  const editModalCardRef = useRef<HTMLDivElement | null>(null)
  const deleteModalCardRef = useRef<HTMLDivElement | null>(null)

  const kpiViewsRef = useRef<HTMLSpanElement | null>(null)
  const kpiLeadsRef = useRef<HTMLSpanElement | null>(null)
  const kpiConversionRef = useRef<HTMLSpanElement | null>(null)
  const kpiRevenueRef = useRef<HTMLSpanElement | null>(null)

  const analytics = useMemo(() => computeOwnerPropertyAnalytics(current), [current])
  const isPaused = current.status === "paused"
  const isPending = current.status === "pending"
  const isSuspended = current.status === "suspended"
  const canTogglePause = current.status === "approved" || current.status === "paused"

  useEffect(() => {
    setCurrent(property)
  }, [property])

  useEffect(() => {
    let active = true
    if (!current.id || current.status !== "approved") {
      setReviews([])
      return
    }
    getPropertyReviews(current.id, 1, 6)
      .then((list) => {
        if (active && Array.isArray(list)) setReviews(list)
      })
      .catch(() => {
        if (active) setReviews([])
      })
    return () => {
      active = false
    }
  }, [current.id, current.status])

  // Coreografía de entrada + conteo animado de métricas KPI
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      animateOwnerStudioEntrance(studioRootRef.current)
      animateCounterElement({
        el: kpiViewsRef.current,
        target: analytics.viewsCount,
        duration: 820,
        delay: 140,
      })
      if (analytics.leadsCount !== null) {
        animateCounterElement({
          el: kpiLeadsRef.current,
          target: analytics.leadsCount,
          duration: 840,
          delay: 200,
        })
      }
      animateCounterElement({
        el: kpiConversionRef.current,
        target: analytics.conversionRate,
        decimals: 1,
        suffix: "%",
        duration: 860,
        delay: 260,
      })
      animateCounterElement({
        el: kpiRevenueRef.current,
        target: analytics.estimatedMonthlyRevenue,
        prefix: "$",
        duration: 920,
        delay: 320,
      })
    })
    return () => cancelAnimationFrame(raf)
  }, [current.id])

  // Re-animar conteo de ingresos si cambia precio o estado pausado
  useEffect(() => {
    animateCounterElement({
      el: kpiRevenueRef.current,
      target: analytics.estimatedMonthlyRevenue,
      prefix: "$",
      duration: 620,
    })
  }, [analytics.estimatedMonthlyRevenue])

  // Animar apertura de modales
  useEffect(() => {
    if (editOpen) {
      requestAnimationFrame(() => animateModalPopIn(editModalCardRef.current))
    }
  }, [editOpen])

  useEffect(() => {
    if (deleteOpen) {
      requestAnimationFrame(() => animateDeleteWarningModal(deleteModalCardRef.current))
    }
  }, [deleteOpen])

  const showToast = (tone: "emerald" | "amber" | "rose", text: string) => {
    setToastMsg({ tone, text })
    requestAnimationFrame(() => {
      animateEditSavedFeedback({
        toastEl: toastRef.current,
        titleEl: null,
        priceEl: null,
      })
    })
  }

  // PATCH /properties/{id} con { status: "paused" } o { status: "approved" } (Sección 3.5)
  const handleTogglePause = async () => {
    if (isTogglingPause || !canTogglePause) return
    setIsTogglingPause(true)
    const targetStatus = isPaused ? "approved" : "paused"
    try {
      const updatedRaw = await updateProperty(current.id, { status: targetStatus })
      const updated = normalizeOwnerProperty({
        ...current,
        ...updatedRaw,
        metrics: {
          ...current.metrics,
          ...(updatedRaw?.metrics || {}),
        },
      })
      setCurrent(updated)
      onPropertyUpdated?.(updated)
      const nowPaused = updated.status === "paused"
      requestAnimationFrame(() => {
        animatePauseToggleEffect({
          buttonEl: pauseBtnRef.current,
          statusBadgeEl: statusBadgeRef.current,
          ringEl: statusRingRef.current,
          heroCardEl: heroCardRef.current,
          isNowPaused: nowPaused,
        })
      })
      showToast(
        nowPaused ? "amber" : "emerald",
        nowPaused
          ? "Publicación pausada: tu posada ya no aparece en Explorar hasta que la reactives."
          : "¡Posada reactivada! Vuelve a estar visible en el catálogo público de TurisVE."
      )
    } catch (err) {
      showToast(
        "rose",
        extractApiErrorMessage(err, "No se pudo cambiar el estado de la publicación.")
      )
    } finally {
      setIsTogglingPause(false)
    }
  }

  const openEditModal = () => {
    setEditError(null)
    setNewCoverUrl(null)
    setEditTitle(current.title)
    setEditCategory(current.category)
    setEditState(current.state)
    setEditMunicipality(current.municipality)
    setEditAddress(current.location.full_address)
    setEditPrice(current.price_per_night)
    setEditDescription(current.description)
    setEditMaxGuests(current.metrics.max_guests)
    setEditBedrooms(current.metrics.bedrooms_count)
    setEditBeds(current.metrics.beds_count)
    setEditBaths(current.metrics.baths_count)
    setEditMinNights(current.policies.min_nights)
    setEditAmenities({ ...current.amenities })
    setEditPolicies({
      no_smoking: Boolean(current.policies.no_smoking),
      no_parties: Boolean(current.policies.no_parties),
      pet_friendly: Boolean(current.policies.pet_friendly),
    })
    setEditOpen(true)
  }

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingCover(true)
    setEditError(null)
    try {
      const publicUrl = await uploadPropertyImage(file)
      setNewCoverUrl(publicUrl)
    } catch (err: any) {
      setEditError(err?.message || "No se pudo subir la fotografía.")
    } finally {
      setUploadingCover(false)
      e.target.value = ""
    }
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editTitle.trim() || !editMunicipality.trim() || !editDescription.trim()) return
    setIsSavingEdit(true)
    setEditError(null)

    const payload: Record<string, any> = {
      name: editTitle.trim(),
      category: editCategory,
      state: editState,
      municipality: editMunicipality.trim(),
      formatted_address: editAddress.trim() || `${editMunicipality.trim()}, ${editState}`,
      description: editDescription.trim(),
      pricing: {
        price_per_night: Number(editPrice),
        currency: current.currency || "USD",
      },
      capacities: {
        max_guests: Number(editMaxGuests),
        bedrooms_count: Number(editBedrooms),
        beds_count: Number(editBeds),
        baths_count: Number(editBaths),
      },
      amenities: editAmenities,
      policies: {
        min_nights: Number(editMinNights),
        ...editPolicies,
      },
    }

    // Solo enviamos image_urls si el dueño subió una nueva portada; si no, el backend conserva las actuales
    if (newCoverUrl) {
      payload.image_urls = [newCoverUrl]
    }

    try {
      const updatedRaw = await updateProperty(current.id, payload)
      const updated = normalizeOwnerProperty({
        ...current,
        ...updatedRaw,
        metrics: {
          ...current.metrics,
          ...(updatedRaw?.metrics || {}),
        },
      })
      setCurrent(updated)
      onPropertyUpdated?.(updated)
      setEditOpen(false)
      setToastMsg({
        tone: "emerald",
        text: "Cambios guardados y sincronizados en tiempo real con tu ficha pública.",
      })
      requestAnimationFrame(() => {
        animateEditSavedFeedback({
          toastEl: toastRef.current,
          titleEl: titleHeadingRef.current,
          priceEl: priceDisplayRef.current,
        })
      })
    } catch (err) {
      setEditError(extractApiErrorMessage(err, "No se pudieron guardar los cambios."))
    } finally {
      setIsSavingEdit(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (isDeleting) return
    setIsDeleting(true)
    const deletedId = current.id
    const deletedTitle = current.title

    try {
      await deleteProperty(deletedId)
      setDeleteOpen(false)
      animatePropertyDeleteExit(studioRootRef.current, () => {
        onPropertyDeleted(deletedId, deletedTitle)
      })
    } catch (err) {
      setDeleteOpen(false)
      setIsDeleting(false)
      showToast("rose", extractApiErrorMessage(err, "No se pudo eliminar la posada."))
    }
  }

  const handleSwitchChartMetric = (next: "views" | "leads") => {
    if (next === chartMetric) return
    setChartMetric(next)
    requestAnimationFrame(() => {
      animateChartBarsWave(chartContainerRef.current)
    })
  }

  const maxDailyValue = Math.max(
    1,
    ...analytics.dailySeries.map((pt) => (chartMetric === "views" ? pt.views : pt.leads))
  )

  const infrastructureItems = [
    {
      id: "power",
      label: "Planta eléctrica",
      active: Boolean(current.amenities.power_generator),
      icon: Zap,
    },
    {
      id: "water",
      label: "Agua continua 24/7",
      active: Boolean(current.amenities.water_tank),
      icon: Droplet,
    },
    {
      id: "wifi",
      label: current.wifi_type === "starlink" ? "Starlink activo" : "Wi-Fi / Fibra",
      active: Boolean(current.amenities.wifi),
      icon: Wifi,
    },
    {
      id: "ac",
      label: "Aire acondicionado",
      active: Boolean(current.amenities.air_conditioning),
      icon: Wind,
    },
    {
      id: "pool",
      label: "Piscina",
      active: Boolean(current.amenities.swimming_pool),
      icon: Waves,
    },
    {
      id: "kitchen",
      label: "Cocina equipada",
      active: Boolean(current.amenities.kitchen),
      icon: Utensils,
    },
    {
      id: "parking",
      label: "Estacionamiento",
      active: Boolean(current.amenities.parking),
      icon: Car,
    },
    {
      id: "hotwater",
      label: "Agua caliente",
      active: Boolean(current.amenities.hot_water),
      icon: Flame,
    },
  ]

  const statusMeta = isPaused
    ? {
        label: "Publicación pausada",
        badgeClass: "bg-amber-50 border-amber-300 text-amber-800",
        ringClass: "border-amber-500",
        icon: <PauseCircle className="w-3.5 h-3.5 text-amber-600" />,
      }
    : isPending
      ? {
          label: "Pendiente de aprobación",
          badgeClass: "bg-sky-50 border-sky-200 text-sky-800",
          ringClass: "border-sky-500",
          icon: <Clock className="w-3.5 h-3.5 text-sky-600" />,
        }
      : isSuspended
        ? {
            label: "Suspendida por moderación",
            badgeClass: "bg-rose-50 border-rose-200 text-rose-800",
            ringClass: "border-rose-500",
            icon: <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />,
          }
        : {
            label: "Activa en catálogo",
            badgeClass: "bg-emerald-50 border-emerald-200 text-emerald-800",
            ringClass: "border-emerald-500",
            icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
          }

  return (
    <div
      ref={studioRootRef}
      data-testid="owner-property-studio"
      className="min-h-[calc(100vh-72px)] bg-[#FAFAFA] pb-24 lg:pb-16 will-change-transform"
    >
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-6 space-y-6">
        {/* Barra contextual superior */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E5E5E5] hover:bg-[#F5F5F5] text-xs font-semibold text-[#171717] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al Perfil</span>
            </button>
            <span className="hidden sm:inline text-[#A3A3A3]" aria-hidden="true">
              /
            </span>
            <span className="hidden sm:inline text-xs font-medium text-[#6F6F6F] truncate">
              Panel de dueño · {current.title}
            </span>
          </div>

          {current.status === "approved" && (
            <button
              type="button"
              onClick={() => onViewPublicDetail(current.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E5E5E5] hover:border-[#171717] text-xs font-semibold text-[#171717] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Ver ficha pública</span>
            </button>
          )}
        </div>

        {/* Notificación animada de acción */}
        {toastMsg && (
          <div
            ref={toastRef}
            role="status"
            className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 will-change-transform ${
              toastMsg.tone === "emerald"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : toastMsg.tone === "rose"
                  ? "bg-rose-50 border-rose-200 text-rose-900"
                  : "bg-amber-50 border-amber-200 text-amber-900"
            }`}
          >
            <div className="flex items-center gap-2">
              {toastMsg.tone === "emerald" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : toastMsg.tone === "rose" ? (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              ) : (
                <PauseCircle className="w-4 h-4 text-amber-600 shrink-0" />
              )}
              <span>{toastMsg.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setToastMsg(null)}
              aria-label="Cerrar aviso"
              className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Hero Split de Gestión (Foto + Estado + 3 Acciones Principales: Pausar, Editar, Eliminar) */}
        <section
          ref={heroCardRef}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 bg-white rounded-2xl border border-[#E5E5E5] p-5 sm:p-6 items-stretch will-change-transform"
        >
          {/* Portada con transición de filtro cuando se pausa */}
          <div
            data-studio-media
            className="lg:col-span-5 relative rounded-xl overflow-hidden bg-neutral-100 min-h-[220px] lg:h-full will-change-transform"
          >
            <img
              src={current.image_url}
              alt={current.title}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-all duration-500 ${
                isPaused || isSuspended
                  ? "grayscale brightness-75 scale-[1.01]"
                  : "grayscale-0 brightness-100"
              }`}
            />
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs">
              <span className="font-medium truncate">
                {CATEGORY_LABELS[current.category] || current.category} · {current.location.short_name}
              </span>
              {current.is_verified && (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-300 shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verificada
                </span>
              )}
            </div>
          </div>

          {/* Identidad, Estado Vivo y Controles de Dueño */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              {/* Estado + Metadatos limpios */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative inline-flex items-center">
                  <span
                    ref={statusRingRef}
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 rounded-lg border-2 opacity-0 will-change-transform ${statusMeta.ringClass}`}
                  />
                  <div
                    ref={statusBadgeRef}
                    data-testid="studio-property-status"
                    className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border will-change-transform ${statusMeta.badgeClass}`}
                  >
                    {statusMeta.icon}
                    <span>{statusMeta.label}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#6F6F6F] tabular-nums">
                  {current.metrics.rating !== null ? (
                    <>
                      <span className="inline-flex items-center gap-1 font-bold text-[#171717]">
                        <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                        {current.metrics.rating.toFixed(1)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {current.metrics.review_count ?? 0}{" "}
                        {(current.metrics.review_count ?? 0) === 1 ? "reseña" : "reseñas"}
                      </span>
                    </>
                  ) : (
                    <span>Sin reseñas aún</span>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <h1
                  ref={titleHeadingRef}
                  className="font-headline text-2xl sm:text-3xl font-extrabold text-[#171717] tracking-tight will-change-transform"
                >
                  {current.title}
                </h1>
                <div className="flex items-baseline gap-1 shrink-0">
                  <span
                    ref={priceDisplayRef}
                    data-testid="studio-price-value"
                    className="inline-block font-headline text-2xl font-extrabold text-[#171717] tabular-nums will-change-transform"
                  >
                    ${current.price_per_night}
                  </span>
                  <span className="text-xs text-[#6F6F6F]">{current.currency} / noche</span>
                </div>
              </div>

              <p className="text-xs text-[#525252] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
                <span>{current.location.full_address}</span>
              </p>

              {/* Resumen compacto de capacidad */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#525252] pt-1 border-t border-[#F0F0F0] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#737373]" />
                  {current.metrics.max_guests} huéspedes
                </span>
                <span className="inline-flex items-center gap-1">
                  <DoorOpen className="w-3.5 h-3.5 text-[#737373]" />
                  {current.metrics.bedrooms_count} hab.
                </span>
                <span className="inline-flex items-center gap-1">
                  <Bed className="w-3.5 h-3.5 text-[#737373]" />
                  {current.metrics.beds_count} camas
                </span>
                <span className="inline-flex items-center gap-1">
                  <Bath className="w-3.5 h-3.5 text-[#737373]" />
                  {current.metrics.baths_count} baños
                </span>
                <span>Mín. {current.policies.min_nights} noches</span>
              </div>

              <p className="text-xs sm:text-[13px] text-[#525252] leading-relaxed line-clamp-2">
                {current.description}
              </p>
            </div>

            {/* 3 Botones Principales de Control del Dueño */}
            <div className="pt-4 border-t border-[#F0F0F0] space-y-2.5">
              <p className="text-[11px] font-semibold text-[#6F6F6F]">
                Acciones de gestión directa sobre tu posada
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  ref={pauseBtnRef}
                  data-studio-action
                  type="button"
                  onClick={handleTogglePause}
                  disabled={isTogglingPause || !canTogglePause}
                  title={
                    !canTogglePause
                      ? "Solo puedes pausar o reactivar propiedades aprobadas."
                      : undefined
                  }
                  className={`px-4 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap will-change-transform ${
                    !canTogglePause
                      ? "bg-[#F5F5F5] border-[#E5E5E5] text-[#A3A3A3] cursor-not-allowed"
                      : isPaused
                        ? "bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white cursor-pointer"
                        : "bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900 cursor-pointer"
                  }`}
                >
                  {isTogglingPause ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isPending ? (
                    <Clock className="w-4 h-4" />
                  ) : isPaused ? (
                    <PlayCircle className="w-4 h-4" />
                  ) : (
                    <PauseCircle className="w-4 h-4" />
                  )}
                  <span>
                    {isPending
                      ? "En revisión"
                      : isSuspended
                        ? "Suspendida"
                        : isPaused
                          ? "Reactivar posada"
                          : "Pausar posada"}
                  </span>
                </button>

                <button
                  data-studio-action
                  type="button"
                  onClick={openEditModal}
                  className="px-4 py-2.5 rounded-xl bg-[#171717] hover:bg-neutral-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap will-change-transform cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Editar posada</span>
                </button>

                <button
                  data-studio-action
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 hover:border-rose-400 text-rose-700 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap will-change-transform cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Tira Full-Width de 4 KPIs de Rendimiento con Contadores Animados */}
        <section
          aria-label="Métricas de rendimiento de la posada"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
        >
          <div
            data-studio-kpi
            className="p-5 rounded-2xl bg-white border border-[#E5E5E5] space-y-2 will-change-transform"
          >
            <div className="flex items-center justify-between text-xs text-[#6F6F6F]">
              <span className="font-semibold">Visitas al anuncio</span>
              <Eye className="w-4 h-4 text-[#525252]" />
            </div>
            <p className="font-headline text-3xl font-extrabold text-[#171717] tabular-nums">
              <span ref={kpiViewsRef}>{analytics.viewsCount}</span>
            </p>
            <p className="text-[11px] text-[#6F6F6F]">
              {isPaused
                ? "Tráfico detenido por pausa"
                : isPending
                  ? "Visible al aprobarse"
                  : "Alcance activo en últimos 30 días"}
            </p>
          </div>

          <div
            data-studio-kpi
            className="p-5 rounded-2xl bg-white border border-[#E5E5E5] space-y-2 will-change-transform"
          >
            <div className="flex items-center justify-between text-xs text-[#6F6F6F]">
              <span className="font-semibold">Consultas y reservas</span>
              <MessageCircle className="w-4 h-4 text-[#E11D48]" />
            </div>
            <p className="font-headline text-3xl font-extrabold text-[#171717] tabular-nums">
              {analytics.leadsCount === null ? (
                <span>—</span>
              ) : (
                <span ref={kpiLeadsRef}>{analytics.leadsCount}</span>
              )}
            </p>
            <p className="text-[11px] text-[#6F6F6F]">
              Clics directos a WhatsApp y solicitudes
            </p>
          </div>

          <div
            data-studio-kpi
            className="p-5 rounded-2xl bg-white border border-[#E5E5E5] space-y-2 will-change-transform"
          >
            <div className="flex items-center justify-between text-xs text-[#6F6F6F]">
              <span className="font-semibold">Tasa de conversión</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="font-headline text-3xl font-extrabold text-[#171717] tabular-nums">
              <span ref={kpiConversionRef}>{analytics.conversionRate.toFixed(1)}%</span>
            </p>
            <p className="text-[11px] text-[#6F6F6F]">
              De visitas que inician conversación
            </p>
          </div>

          <div
            data-studio-kpi
            className="p-5 rounded-2xl bg-white border border-[#E5E5E5] space-y-2 will-change-transform"
          >
            <div className="flex items-center justify-between text-xs text-[#6F6F6F]">
              <span className="font-semibold">Ingreso mensual est.</span>
              <DollarSign className="w-4 h-4 text-[#171717]" />
            </div>
            <p className="font-headline text-3xl font-extrabold text-[#171717] tabular-nums">
              <span ref={kpiRevenueRef}>
                ${analytics.estimatedMonthlyRevenue.toLocaleString("en-US")}
              </span>
            </p>
            <p className="text-[11px] text-[#6F6F6F] tabular-nums">
              {isPaused || isPending || isSuspended
                ? "0 noches proyectadas (inactiva)"
                : `${analytics.estimatedMonthlyNights} noches · ${analytics.occupancyPercent}% ocupación est.`}
            </p>
          </div>
        </section>

        {/* Gráfico Interactivo 7 Días + Infraestructura & Reseñas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Actividad Semanal Animada */}
          <section
            ref={chartContainerRef}
            data-studio-block
            className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E5E5] p-5 sm:p-6 flex flex-col justify-between gap-5 will-change-transform"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-headline text-base font-bold text-[#171717]">
                  Desempeño de los últimos 7 días
                </h2>
                <p className="text-xs text-[#6F6F6F]">
                  {chartMetric === "views"
                    ? "Distribución diaria de visitas orgánicas en Explorar"
                    : "Consultas de huéspedes y clics de reserva por día"}
                </p>
              </div>

              {/* Control segmentado interactivo */}
              <div
                role="tablist"
                aria-label="Métrica del gráfico"
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F4F4F5] self-start sm:self-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartMetric === "views"}
                  onClick={() => handleSwitchChartMetric("views")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    chartMetric === "views"
                      ? "bg-white text-[#171717] shadow-xs"
                      : "text-[#6F6F6F] hover:text-[#171717]"
                  }`}
                >
                  Visitas
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartMetric === "leads"}
                  onClick={() => handleSwitchChartMetric("leads")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    chartMetric === "leads"
                      ? "bg-white text-[#171717] shadow-xs"
                      : "text-[#6F6F6F] hover:text-[#171717]"
                  }`}
                >
                  Consultas
                </button>
              </div>
            </div>

            {/* Barras animadas con origin-bottom */}
            <div className="grid grid-cols-7 gap-2.5 sm:gap-3 items-end h-48 pt-4">
              {analytics.dailySeries.map((point) => {
                const value = chartMetric === "views" ? point.views : point.leads
                const heightPct = Math.max(14, Math.round((value / maxDailyValue) * 100))
                const isPeak = value === maxDailyValue && value > 0
                const isHovered = hoveredDay === point.day

                return (
                  <div
                    key={point.day}
                    onMouseEnter={() => setHoveredDay(point.day)}
                    onMouseLeave={() => setHoveredDay(null)}
                    className="h-full flex flex-col items-center justify-end gap-2 group"
                  >
                    <span
                      data-studio-bar-val
                      className={`text-[11px] font-mono font-bold tabular-nums transition-colors ${
                        isHovered || isPeak ? "text-[#171717]" : "text-[#737373]"
                      }`}
                    >
                      {value}
                    </span>

                    <div className="w-full flex-1 flex items-end">
                      <div
                        data-studio-bar
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t-xl origin-bottom transition-colors duration-200 will-change-transform ${
                          isPaused
                            ? "bg-amber-200 group-hover:bg-amber-300"
                            : chartMetric === "leads"
                              ? isPeak
                                ? "bg-[#E11D48]"
                                : "bg-[#FDA4AF] group-hover:bg-[#E11D48]"
                              : isPeak
                                ? "bg-[#171717]"
                                : "bg-[#D4D4D8] group-hover:bg-[#171717]"
                        }`}
                      />
                    </div>

                    <span className="text-[11px] font-semibold text-[#525252]">{point.day}</span>
                  </div>
                )
              })}
            </div>

            <div className="pt-3 border-t border-[#F0F0F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#6F6F6F]">
              <span>
                Mejor día:{" "}
                <strong className="text-[#171717]">Sábado</strong> (mayor intención de escapada)
              </span>
              <span className="font-mono tabular-nums text-[#171717] font-semibold">
                {analytics.infrastructureVerifiedCount}/{analytics.infrastructureTotalCount} servicios verificados
              </span>
            </div>
          </section>

          {/* Columna Derecha: Auditoría de Infraestructura + Últimas Reseñas */}
          <section
            data-studio-block
            className="lg:col-span-5 bg-white rounded-2xl border border-[#E5E5E5] p-5 sm:p-6 flex flex-col justify-between gap-5 will-change-transform"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-base font-bold text-[#171717]">
                  Infraestructura publicada
                </h2>
                <button
                  type="button"
                  onClick={openEditModal}
                  className="text-xs font-semibold text-[#E11D48] hover:underline underline-offset-2 cursor-pointer"
                >
                  Ajustar servicios
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {infrastructureItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <div
                      key={item.id}
                      className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2 ${
                        item.active
                          ? "bg-[#FAFAFA] border-[#E5E5E5] text-[#171717] font-semibold"
                          : "bg-white border-dashed border-[#E5E5E5] text-[#A3A3A3] line-through"
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          item.active ? "text-[#171717]" : "text-[#D4D4D8]"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[#F0F0F0] space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#171717]">Últimas reseñas recibidas</h3>
                <span className="text-[11px] text-[#6F6F6F] tabular-nums">
                  {reviews.length} registradas
                </span>
              </div>

              {reviews.length === 0 ? (
                <p className="text-xs text-[#6F6F6F]">
                  Aún no hay reseñas para esta posada. Las opiniones de tus huéspedes aparecerán aquí.
                </p>
              ) : (
                <div className="space-y-2">
                  {reviews.slice(0, 2).map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3 rounded-xl bg-[#FAFAFA] border border-[#EAEAEA] space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#171717] truncate">
                          {rev.user_name || rev.author_name || "Huésped verificado"}
                        </span>
                        {typeof rev.rating === "number" && (
                          <span className="inline-flex items-center gap-1 font-bold text-[#171717] tabular-nums shrink-0">
                            <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                            {rev.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#525252] line-clamp-2 leading-snug">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* MODAL DE EDICIÓN COMPLETA (PATCH /properties/{id}) */}
      {editOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Editar posada"
          onClick={() => !isSavingEdit && setEditOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            ref={editModalCardRef}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white rounded-2xl border border-[#E5E5E5] shadow-xl overflow-hidden my-auto will-change-transform"
          >
            <div className="px-6 py-4 border-b border-[#E5E5E5] flex items-center justify-between">
              <div>
                <h2 className="font-headline text-lg font-extrabold text-[#171717]">
                  Editar posada
                </h2>
                <p className="text-xs text-[#6F6F6F]">
                  Actualiza tarifa, capacidad, servicios o portada al instante
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Cerrar edición"
                className="w-9 h-9 rounded-full hover:bg-[#F5F5F5] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEdit}
              className="p-6 space-y-5 max-h-[76vh] overflow-y-auto"
            >
              {editError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
                  {editError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="edit-prop-title"
                    className="block text-xs font-bold text-[#171717] mb-1"
                  >
                    Nombre del alojamiento
                  </label>
                  <input
                    id="edit-prop-title"
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E5] focus:border-[#171717] focus:bg-white rounded-xl text-sm outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-prop-category"
                    className="block text-xs font-bold text-[#171717] mb-1"
                  >
                    Categoría
                  </label>
                  <select
                    id="edit-prop-category"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as PropertyCategory)}
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl text-sm outline-none"
                  >
                    <option value="posada">Posada</option>
                    <option value="casa_playa">Casa de Playa</option>
                    <option value="cabana">Cabaña</option>
                    <option value="glamping">Glamping</option>
                    <option value="hotel">Hotel Boutique</option>
                    <option value="apartamento">Apartamento</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-prop-price"
                    className="block text-xs font-bold text-[#171717] mb-1"
                  >
                    Precio por noche ({current.currency})
                  </label>
                  <input
                    id="edit-prop-price"
                    type="number"
                    min={1}
                    max={99999999}
                    step="0.01"
                    required
                    value={editPrice}
                    onChange={(e) => setEditPrice(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E5] focus:border-[#171717] focus:bg-white rounded-xl text-sm font-bold tabular-nums outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-prop-state"
                    className="block text-xs font-bold text-[#171717] mb-1"
                  >
                    Estado
                  </label>
                  <select
                    id="edit-prop-state"
                    value={editState}
                    onChange={(e) => setEditState(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl text-sm outline-none"
                  >
                    {VENEZUELA_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-prop-muni"
                    className="block text-xs font-bold text-[#171717] mb-1"
                  >
                    Municipio / Destino
                  </label>
                  <input
                    id="edit-prop-muni"
                    type="text"
                    required
                    value={editMunicipality}
                    onChange={(e) => setEditMunicipality(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E5] focus:bg-white rounded-xl text-sm outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="edit-prop-address"
                    className="block text-xs font-bold text-[#171717] mb-1"
                  >
                    Dirección referencial
                  </label>
                  <input
                    id="edit-prop-address"
                    type="text"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E5] focus:bg-white rounded-xl text-sm outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  { id: "guests", label: "Huéspedes", val: editMaxGuests, set: setEditMaxGuests },
                  { id: "bedrooms", label: "Cuartos", val: editBedrooms, set: setEditBedrooms },
                  { id: "beds", label: "Camas", val: editBeds, set: setEditBeds },
                  { id: "baths", label: "Baños", val: editBaths, set: setEditBaths },
                  { id: "minNights", label: "Mín. noches", val: editMinNights, set: setEditMinNights },
                ].map((f) => (
                  <div key={f.id}>
                    <label
                      htmlFor={`edit-cap-${f.id}`}
                      className="block text-[11px] font-semibold text-[#525252] mb-1"
                    >
                      {f.label}
                    </label>
                    <input
                      id={`edit-cap-${f.id}`}
                      type="number"
                      min={1}
                      max={30}
                      value={f.val}
                      onChange={(e) => f.set(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl text-sm font-bold tabular-nums outline-none"
                    />
                  </div>
                ))}
              </div>

              {/* Portada real en Supabase Storage (opcional — si no cambia, conserva las fotos actuales) */}
              <div className="space-y-2">
                <span className="block text-xs font-bold text-[#171717]">
                  Fotografía de portada (opcional)
                </span>
                <div className="flex items-center gap-3">
                  <img
                    src={newCoverUrl || current.image_url}
                    alt={editTitle}
                    referrerPolicy="no-referrer"
                    className="w-20 h-14 rounded-xl object-cover border border-[#E5E5E5] bg-neutral-100 shrink-0"
                  />
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] hover:bg-[#F5F5F5] text-xs font-semibold text-[#171717] cursor-pointer">
                    {uploadingCover ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E11D48]" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-[#E11D48]" />
                    )}
                    <span>{uploadingCover ? "Subiendo..." : "Cambiar portada (JPEG/PNG/WebP)"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleCoverUpload}
                      disabled={uploadingCover}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold text-[#171717]">
                  Infraestructura y servicios
                </span>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["power_generator", "Planta Eléctrica"],
                      ["water_tank", "Agua 24/7"],
                      ["wifi", "Starlink / Wi-Fi"],
                      ["air_conditioning", "Aire Acondicionado"],
                      ["swimming_pool", "Piscina"],
                      ["kitchen", "Cocina"],
                      ["parking", "Estacionamiento"],
                      ["hot_water", "Agua Caliente"],
                    ] as const
                  ).map(([key, label]) => {
                    const active = editAmenities[key]
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setEditAmenities((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? "bg-[#171717] border-[#171717] text-white"
                            : "bg-white border-[#E5E5E5] text-[#525252]"
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold text-[#171717]">Políticas</span>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["no_smoking", "No Fumar"],
                      ["no_parties", "Sin Fiestas"],
                      ["pet_friendly", "Pet Friendly"],
                    ] as const
                  ).map(([key, label]) => {
                    const active = editPolicies[key]
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setEditPolicies((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? "bg-[#FFF1F2] border-[#E11D48] text-[#BE123C]"
                            : "bg-white border-[#E5E5E5] text-[#525252]"
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-prop-desc"
                  className="block text-xs font-bold text-[#171717] mb-1"
                >
                  Descripción
                </label>
                <textarea
                  id="edit-prop-desc"
                  rows={3}
                  required
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-[#E5E5E5] focus:bg-white rounded-xl text-sm outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#F0F0F0]">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  disabled={isSavingEdit}
                  className="px-4 py-2.5 rounded-xl bg-white border border-[#E5E5E5] hover:bg-[#F5F5F5] text-xs font-semibold text-[#171717] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit || uploadingCover}
                  className="px-5 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isSavingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Guardar cambios</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMACIÓN PARA ELIMINAR (DELETE /properties/{id}) */}
      {deleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar eliminación de posada"
          onClick={() => !isDeleting && setDeleteOpen(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            ref={deleteModalCardRef}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-[#E5E5E5] p-6 space-y-5 shadow-xl will-change-transform"
          >
            <div className="flex items-start gap-3.5">
              <div
                data-delete-icon
                className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0 will-change-transform"
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-headline text-lg font-extrabold text-[#171717]">
                  ¿Eliminar «{current.title}»?
                </h2>
                <p className="text-xs text-[#525252] leading-relaxed">
                  Esta publicación saldrá de inmediato del catálogo de TurisVE y de tu perfil de
                  dueño. Si solo quieres ocultarla temporalmente, puedes usar <strong>Pausar</strong>.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#F0F0F0]">
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                disabled={isDeleting}
                className="px-4 py-2.5 rounded-xl bg-white border border-[#E5E5E5] hover:bg-[#F5F5F5] text-xs font-semibold text-[#171717] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {isDeleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Sí, eliminar posada</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
