"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import {
  ArrowLeft,
  Share2,
  Heart,
  Users,
  Bed,
  Bath,
  ShieldCheck,
  MapPin,
  Loader2,
  Compass,
  MessageCircle,
  CheckCircle2,
  Zap,
  Droplet,
  Wifi,
  Waves,
  CigaretteOff,
  PawPrint,
  CalendarDays,
  Utensils,
  Car,
  Flame,
  Wind,
  PartyPopper,
  Star,
  Check,
  XCircle,
  Copy,
  Clock,
  Info,
  ArrowDown,
  DoorOpen,
} from "lucide-react"
import { supabase } from "@/shared/lib/supabase"
import {
  getPropertyById,
  toggleFavorite,
  getPropertyReviews,
  createPropertyReview,
  getHostMetrics,
  quoteBooking,
  startConversation,
  extractApiErrorMessage,
} from "@/shared/services/api"
import {
  buildExplainedAmenities,
  buildExplainedPolicies,
  buildQuickDatePresets,
  buildRatingDistribution,
  buildReadinessSpecs,
  getStarRatingLabel,
} from "./propertyDetails"
import {
  animateBookingPositiveState,
  animateFavoriteToggle,
  animateQuoteBreakdown,
  animateReviewPublished,
} from "./detailAnimations"
import { PropertyGallery } from "./property-gallery"
import { saveLocalReservation } from "@/features/trips/reservations-storage"

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80"

interface PropertyDetailProps {
  property: any
  onBack: () => void
  onOpenMessages?: () => void
  onOpenTrips?: () => void
  onDataChanged?: () => void
}

const CATEGORY_LABELS: Record<string, string> = {
  posada: "Posada",
  casa_playa: "Casa de Playa",
  cabana: "Cabaña",
  glamping: "Glamping",
  hotel: "Hotel Boutique",
  apartamento: "Apartamento",
}

const SECTION_LINKS = [
  { id: "resumen", label: "Resumen" },
  { id: "infraestructura", label: "Infraestructura" },
  { id: "normas", label: "Normas" },
  { id: "anfitrion", label: "Anfitrión" },
  { id: "resenas", label: "Reseñas" },
  { id: "ubicacion", label: "Ubicación" },
]

function renderAmenityIcon(id: string, included: boolean) {
  const muted = !included ? "text-[#A3A3A3]" : ""
  switch (id) {
    case "power_generator":
      return <Zap className={`w-4 h-4 shrink-0 ${included ? "text-amber-600" : muted}`} />
    case "water_tank":
      return <Droplet className={`w-4 h-4 shrink-0 ${included ? "text-blue-600" : muted}`} />
    case "wifi":
      return <Wifi className={`w-4 h-4 shrink-0 ${included ? "text-[#E11D48]" : muted}`} />
    case "air_conditioning":
      return <Wind className={`w-4 h-4 shrink-0 ${included ? "text-sky-600" : muted}`} />
    case "swimming_pool":
      return <Waves className={`w-4 h-4 shrink-0 ${included ? "text-cyan-600" : muted}`} />
    case "kitchen":
      return <Utensils className={`w-4 h-4 shrink-0 ${included ? "text-orange-600" : muted}`} />
    case "parking":
      return <Car className={`w-4 h-4 shrink-0 ${included ? "text-indigo-600" : muted}`} />
    case "hot_water":
      return <Flame className={`w-4 h-4 shrink-0 ${included ? "text-rose-600" : muted}`} />
    default:
      return <CheckCircle2 className={`w-4 h-4 shrink-0 ${included ? "text-emerald-600" : muted}`} />
  }
}

function renderPolicyIcon(id: string) {
  switch (id) {
    case "min_nights":
      return <CalendarDays className="w-4 h-4 text-[#171717] shrink-0" />
    case "pets":
      return <PawPrint className="w-4 h-4 text-[#171717] shrink-0" />
    case "parties":
      return <PartyPopper className="w-4 h-4 text-[#171717] shrink-0" />
    case "smoking":
      return <CigaretteOff className="w-4 h-4 text-[#171717] shrink-0" />
    default:
      return <Info className="w-4 h-4 text-[#171717] shrink-0" />
  }
}

function renderReadinessIcon(id: "capacity" | "power" | "water" | "wifi") {
  switch (id) {
    case "capacity":
      return <Users className="w-4 h-4 text-[#171717]" />
    case "power":
      return <Zap className="w-4 h-4 text-amber-600" />
    case "water":
      return <Droplet className="w-4 h-4 text-blue-600" />
    case "wifi":
      return <Wifi className="w-4 h-4 text-[#E11D48]" />
  }
}

export function PropertyDetail({
  property,
  onBack,
  onOpenMessages,
  onOpenTrips,
  onDataChanged,
}: PropertyDetailProps) {
  const [detail, setDetail] = useState<any>(property)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [shareCopied, setShareCopied] = useState(false)
  const [gpsCopied, setGpsCopied] = useState(false)

  useEffect(() => {
    let active = true
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (active) setCurrentUserId(data?.user?.id || null)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    setDetail(property)
    setIsFavorite(Boolean(property?.is_favorite))
    setBookingSuccess(false)
    setBookingError(null)
    setWhatsappConfirmation(null)
  }, [property])

  const today = new Date().toISOString().split("T")[0]

  const [checkIn, setCheckIn] = useState<string>("")
  const [checkOut, setCheckOut] = useState<string>("")
  const [guests, setGuests] = useState<number>(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [bookingSuccess, setBookingSuccess] = useState(false)
  const [bookingError, setBookingError] = useState<string | null>(null)
  const [whatsappConfirmation, setWhatsappConfirmation] = useState<string | null>(null)

  const [quoteData, setQuoteData] = useState<any>(null)
  const [loadingQuote, setLoadingQuote] = useState(false)
  const [quoteError, setQuoteError] = useState<string | null>(null)

  const [isFavorite, setIsFavorite] = useState<boolean>(Boolean(detail?.is_favorite))
  const [isTogglingFavorite, setIsTogglingFavorite] = useState(false)

  const [hostMetrics, setHostMetrics] = useState<{
    host_rating: number | null
    review_count: number | null
    response_rate: string | null
    response_time_text: string | null
  } | null>(null)

  const [reviews, setReviews] = useState<any[]>([])
  const [loadingReviews, setLoadingReviews] = useState<boolean>(true)
  const [reviewRating, setReviewRating] = useState<number>(5)
  const [reviewComment, setReviewComment] = useState<string>("")
  const [submittingReview, setSubmittingReview] = useState<boolean>(false)
  const [reviewJustPublished, setReviewJustPublished] = useState<boolean>(false)
  const [highlightedReviewId, setHighlightedReviewId] = useState<string | null>(null)
  const [reviewFeedback, setReviewFeedback] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)

  const [isTrackingClick, setIsTrackingClick] = useState(false)

  // Refs para animaciones con anime.js
  const favBtnRef = useRef<HTMLButtonElement | null>(null)
  const favRingRef = useRef<HTMLSpanElement | null>(null)
  const favParticlesRef = useRef<(HTMLSpanElement | null)[]>([])

  const quoteBoxRef = useRef<HTMLDivElement | null>(null)
  const bookingBtnRef = useRef<HTMLButtonElement | null>(null)
  const bookingSuccessCardRef = useRef<HTMLDivElement | null>(null)
  const bookingSuccessBadgeRef = useRef<HTMLDivElement | null>(null)
  const bookingSuccessRingRef = useRef<HTMLSpanElement | null>(null)
  const bookingCelebrationDotsRef = useRef<(HTMLSpanElement | null)[]>([])

  const overallRatingScoreRef = useRef<HTMLSpanElement | null>(null)
  const reviewsListRef = useRef<HTMLDivElement | null>(null)
  const reviewFeedbackRef = useRef<HTMLDivElement | null>(null)
  const reviewSubmitBtnRef = useRef<HTMLButtonElement | null>(null)

  // Extracción segura según el contrato oficial de GET /properties/{id}
  const propertyId = String(detail?.id || detail?.property_id || "")
  const title = detail?.title || detail?.name || "Alojamiento TurisVE"
  const category = detail?.category || "posada"
  const categoryLabel = CATEGORY_LABELS[category] || category

  const fullAddress =
    detail?.location?.full_address || detail?.formatted_address || "Venezuela"
  const shortName =
    detail?.location?.short_name ||
    [detail?.municipality, detail?.state].filter(Boolean).join(", ") ||
    "Venezuela"
  const locationState = detail?.location?.state || detail?.state || shortName
  const locationMunicipality = detail?.location?.municipality || detail?.municipality || ""
  const latitude = Number(detail?.location?.latitude ?? detail?.latitude ?? 10.4806)
  const longitude = Number(detail?.location?.longitude ?? detail?.longitude ?? -66.9036)

  const price = Number(
    detail?.pricing?.price_per_night ?? detail?.price_per_night ?? detail?.price ?? 0
  )
  const currency = detail?.pricing?.currency || detail?.currency || "USD"

  const maxGuests = Number(detail?.metrics?.max_guests ?? detail?.capacities?.max_guests ?? 4)
  const bedroomsCount = Number(
    detail?.metrics?.bedrooms_count ?? detail?.capacities?.bedrooms_count ?? 1
  )
  const bedsCount = Number(detail?.metrics?.beds_count ?? detail?.capacities?.beds_count ?? 1)
  const bathsCount = Number(detail?.metrics?.baths_count ?? detail?.capacities?.baths_count ?? 1)

  // Reputación y Leads (estricto: nunca ?? 5.0; "—" si total_clicks viene null)
  const ratingValue =
    typeof detail?.metrics?.rating === "number" ? detail.metrics.rating : null
  const reviewCountValue =
    typeof detail?.metrics?.review_count === "number" ? detail.metrics.review_count : null
  const totalClicksValue =
    typeof detail?.metrics?.total_clicks === "number"
      ? detail.metrics.total_clicks
      : typeof detail?.total_clicks === "number"
        ? detail.total_clicks
        : null

  const policies = {
    min_nights: Math.max(1, Number(detail?.policies?.min_nights) || 1),
    no_parties: Boolean(detail?.policies?.no_parties),
    no_smoking: Boolean(detail?.policies?.no_smoking),
    pet_friendly: Boolean(detail?.policies?.pet_friendly),
  }

  const host = detail?.host || {}
  const hostId = host?.id || detail?.owner_id || null
  const isOwnProperty = Boolean(currentUserId && hostId && currentUserId === hostId)
  const hostName = host?.full_name || "Anfitrión TurisVE"
  const hostAvatar = host?.avatar_url || ""
  const isHostVerified = Boolean(host?.is_verified)
  const isVerified = Boolean(detail?.is_verified ?? host?.is_verified)

  const resolvedHostRating =
    typeof hostMetrics?.host_rating === "number" ? hostMetrics.host_rating : null
  const resolvedHostReviewCount =
    typeof hostMetrics?.review_count === "number" ? hostMetrics.review_count : null
  const resolvedResponseRate =
    typeof hostMetrics?.response_rate === "string" && hostMetrics.response_rate.trim()
      ? hostMetrics.response_rate.trim()
      : null
  const resolvedResponseTime =
    (typeof hostMetrics?.response_time_text === "string" &&
      hostMetrics.response_time_text.trim()) ||
    (typeof host?.response_time_text === "string" && host.response_time_text.trim()) ||
    null

  // Normalizar images de Array<{id, image_url}> o string[] a string[]
  const images = useMemo(() => {
    const raw = detail?.images || detail?.photos || []
    if (Array.isArray(raw) && raw.length > 0) {
      const normalized = raw
        .map((img: any) =>
          typeof img === "string" ? img : img?.image_url || img?.url || ""
        )
        .filter((url: string) => Boolean(url && url.trim()))
      if (normalized.length > 0) return normalized
    }
    if (detail?.image_url) return [detail.image_url]
    return [FALLBACK_IMAGE]
  }, [detail])

  const readinessSpecs = useMemo(() => buildReadinessSpecs(detail), [detail])
  const explainedAmenities = useMemo(() => buildExplainedAmenities(detail), [detail])
  const essentialAmenities = useMemo(
    () => explainedAmenities.filter((a) => a.category === "essential"),
    [explainedAmenities]
  )
  const comfortAmenities = useMemo(
    () => explainedAmenities.filter((a) => a.category === "comfort"),
    [explainedAmenities]
  )
  const explainedPolicies = useMemo(() => buildExplainedPolicies(detail), [detail])
  const quickPresets = useMemo(
    () => buildQuickDatePresets(policies.min_nights),
    [policies.min_nights]
  )
  const ratingDistribution = useMemo(() => buildRatingDistribution(reviews), [reviews])

  // Cargar reseñas + métricas del anfitrión
  useEffect(() => {
    if (!propertyId) return
    let isMounted = true
    setLoadingReviews(true)

    getPropertyReviews(propertyId, 1, 20)
      .then((data) => {
        if (isMounted) setReviews(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (isMounted) setReviews([])
      })
      .finally(() => {
        if (isMounted) setLoadingReviews(false)
      })

    if (hostId) {
      getHostMetrics(hostId)
        .then((metrics) => {
          if (isMounted && metrics) {
            setHostMetrics({
              host_rating:
                typeof metrics.host_rating === "number" ? metrics.host_rating : null,
              review_count:
                typeof metrics.review_count === "number" ? metrics.review_count : null,
              response_rate:
                typeof metrics.response_rate === "string" ? metrics.response_rate : null,
              response_time_text:
                typeof metrics.response_time_text === "string"
                  ? metrics.response_time_text
                  : null,
            })
          }
        })
        .catch(() => {})
    }

    return () => {
      isMounted = false
    }
  }, [propertyId, hostId])

  // Cotización financiera real (POST /bookings/quote)
  useEffect(() => {
    if (!propertyId || !checkIn || !checkOut || bookingSuccess) {
      if (!bookingSuccess) setQuoteData(null)
      setQuoteError(null)
      return
    }

    let active = true
    setLoadingQuote(true)
    setQuoteError(null)

    quoteBooking({
      property_id: propertyId,
      check_in: checkIn,
      check_out: checkOut,
      guests_count: guests,
    })
      .then((data) => {
        if (active) setQuoteData(data)
      })
      .catch((err) => {
        if (active) {
          setQuoteError(extractApiErrorMessage(err, "No se pudo cotizar estas fechas."))
          setQuoteData(null)
        }
      })
      .finally(() => {
        if (active) setLoadingQuote(false)
      })

    return () => {
      active = false
    }
  }, [propertyId, checkIn, checkOut, guests, bookingSuccess])

  useEffect(() => {
    if (quoteData && !loadingQuote) {
      requestAnimationFrame(() => {
        animateQuoteBreakdown(quoteBoxRef.current)
      })
    }
  }, [quoteData, loadingQuote])

  useEffect(() => {
    if (!bookingSuccess) return
    requestAnimationFrame(() => {
      const btnCheck = bookingBtnRef.current?.querySelector("[data-booking-check]") || null
      const dots = bookingCelebrationDotsRef.current.filter(
        (el): el is HTMLSpanElement => el !== null
      )
      animateBookingPositiveState({
        buttonEl: bookingBtnRef.current,
        buttonCheckEl: btnCheck,
        successCardEl: bookingSuccessCardRef.current,
        successBadgeEl: bookingSuccessBadgeRef.current,
        successRingEl: bookingSuccessRingRef.current,
        celebrationDots: dots,
      })
    })
  }, [bookingSuccess])

  const nights = quoteData?.nights_count || 0
  const totalPrice = quoteData?.total_amount || 0

  const handleShare = () => {
    if (navigator.clipboard && window.location) {
      navigator.clipboard.writeText(window.location.href).catch(() => {})
    }
    setShareCopied(true)
    setTimeout(() => setShareCopied(false), 2000)
  }

  const handleCopyGps = () => {
    const coords = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
    if (navigator.clipboard) {
      navigator.clipboard.writeText(coords).catch(() => {})
    }
    setGpsCopied(true)
    setTimeout(() => setGpsCopied(false), 2000)
  }

  const handleToggleFavorite = async () => {
    if (!propertyId || isTogglingFavorite) return
    setIsTogglingFavorite(true)
    const previousState = isFavorite
    const nextState = !previousState
    setIsFavorite(nextState)

    requestAnimationFrame(() => {
      const iconEl = favBtnRef.current?.querySelector("svg") || null
      const particles = favParticlesRef.current.filter(
        (el): el is HTMLSpanElement => el !== null
      )
      animateFavoriteToggle({
        buttonEl: favBtnRef.current,
        iconEl,
        ringEl: favRingRef.current,
        particles,
        isNowFavorite: nextState,
      })
    })

    try {
      await toggleFavorite(propertyId, previousState)
      onDataChanged?.()
    } catch {
      setIsFavorite(previousState)
    } finally {
      setIsTogglingFavorite(false)
    }
  }

  const refreshPropertyDetail = async () => {
    if (!propertyId) return
    const fresh = await getPropertyById(propertyId).catch(() => null)
    if (fresh) setDetail(fresh)
    onDataChanged?.()
  }

  // Leads: siempre pasar por POST /conversations/start antes de abrir whatsapp_url
  const handleWhatsAppClick = async () => {
    if (!propertyId) return
    if (!hostId) {
      setBookingError("No se encontró el anfitrión asociado a esta propiedad.")
      return
    }

    setIsTrackingClick(true)
    setBookingError(null)

    const initialMessage =
      checkIn && checkOut
        ? `Hola, quisiera consultar disponibilidad para "${title}" del ${checkIn} al ${checkOut} para ${guests} ${
            guests === 1 ? "persona" : "personas"
          }.`
        : `Hola, me gustaría obtener información del alojamiento "${title}" (${shortName}).`

    try {
      const res = await startConversation({
        property_id: propertyId,
        host_id: hostId,
        initial_message: initialMessage,
      })
      if (res?.whatsapp_url) {
        window.open(res.whatsapp_url, "_blank", "noopener,noreferrer")
      }
      await refreshPropertyDetail()
      setWhatsappConfirmation(`Conversación iniciada con ${hostName}.`)
    } catch (err) {
      setBookingError(
        extractApiErrorMessage(err, "No se pudo iniciar la conversación con el anfitrión.")
      )
    } finally {
      setIsTrackingClick(false)
    }
  }

  // Solicitar reserva: pasa por POST /conversations/start con el desglose cotizado y abre whatsapp_url
  const handleBooking = async () => {
    if (!quoteData || nights < policies.min_nights || bookingSuccess || !propertyId) return
    if (!hostId) {
      setBookingError("No se encontró el anfitrión asociado a esta propiedad.")
      return
    }

    setIsSubmitting(true)
    setBookingError(null)

    const bookingMessage = `Hola, acabo de solicitar reserva para "${title}" del ${checkIn} al ${checkOut} (${nights} ${
      nights === 1 ? "noche" : "noches"
    }) para ${guests} ${guests === 1 ? "huésped" : "huéspedes"}. Total cotizado: $${totalPrice} ${currency}.`

    try {
      const res = await startConversation({
        property_id: propertyId,
        host_id: hostId,
        initial_message: bookingMessage,
      })
      if (res?.whatsapp_url) {
        window.open(res.whatsapp_url, "_blank", "noopener,noreferrer")
      }
      saveLocalReservation({
        id: res?.conversation_id || `${propertyId}-${Date.now()}`,
        property_id: propertyId,
        property_title: title,
        property_image: images[0] || FALLBACK_IMAGE,
        host_name: hostName,
        location_label: shortName,
        check_in: checkIn,
        check_out: checkOut,
        nights,
        guests,
        total_amount: totalPrice,
        currency,
        created_at: new Date().toISOString(),
        whatsapp_url: res?.whatsapp_url || undefined,
      })
      await refreshPropertyDetail()
      setBookingSuccess(true)
    } catch (err) {
      setBookingError(extractApiErrorMessage(err, "No se pudo completar la solicitud."))
    } finally {
      setIsSubmitting(false)
    }
  }

  // Reseñas en vivo: POST /properties/{id}/reviews + refresco inmediato + animación anime.js
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!propertyId || submittingReview) return
    if (!reviewComment.trim()) {
      setReviewFeedback({ type: "error", text: "Escribe un comentario antes de publicar." })
      return
    }

    setSubmittingReview(true)
    setReviewFeedback(null)

    try {
      const createdReview = await createPropertyReview(propertyId, {
        rating: reviewRating,
        comment: reviewComment.trim(),
      })

      setReviewComment("")
      setReviewRating(5)

      const [freshDetail, freshReviews, freshHostMetrics] = await Promise.all([
        getPropertyById(propertyId).catch(() => null),
        getPropertyReviews(propertyId, 1, 20).catch(() => null),
        hostId ? getHostMetrics(hostId).catch(() => null) : Promise.resolve(null),
      ])

      if (freshDetail) setDetail(freshDetail)
      if (Array.isArray(freshReviews)) setReviews(freshReviews)
      if (freshHostMetrics) {
        setHostMetrics({
          host_rating:
            typeof freshHostMetrics.host_rating === "number"
              ? freshHostMetrics.host_rating
              : null,
          review_count:
            typeof freshHostMetrics.review_count === "number"
              ? freshHostMetrics.review_count
              : null,
          response_rate:
            typeof freshHostMetrics.response_rate === "string"
              ? freshHostMetrics.response_rate
              : null,
          response_time_text:
            typeof freshHostMetrics.response_time_text === "string"
              ? freshHostMetrics.response_time_text
              : null,
        })
      }

      onDataChanged?.()
      if (createdReview?.id) setHighlightedReviewId(createdReview.id)
      setReviewJustPublished(true)
      setReviewFeedback({ type: "success", text: "¡Gracias! Tu reseña ya está publicada." })

      requestAnimationFrame(() => {
        const firstCard =
          reviewsListRef.current?.querySelector<HTMLElement>("article") || null
        if (firstCard) {
          firstCard.scrollIntoView({ behavior: "smooth", block: "nearest" })
        }
        animateReviewPublished({
          buttonEl: reviewSubmitBtnRef.current,
          feedbackEl: reviewFeedbackRef.current,
          firstReviewCardEl: firstCard,
          ratingScoreEl: overallRatingScoreRef.current,
        })
      })

      setTimeout(() => {
        setReviewJustPublished(false)
        setHighlightedReviewId(null)
      }, 2800)
    } catch (err) {
      setReviewFeedback({
        type: "error",
        text: extractApiErrorMessage(err, "No se pudo publicar tu reseña."),
      })
    } finally {
      setSubmittingReview(false)
    }
  }

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId)
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-24 lg:pb-14">
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-4 space-y-5">
        {/* Barra superior de retorno + acciones */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#6F6F6F] min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Volver al catálogo"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#171717] bg-white border border-[#E5E5E5] hover:bg-[#F5F5F5] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="sm:hidden">Volver</span>
              <span className="hidden sm:inline">Volver al catálogo</span>
            </button>
            <span className="hidden md:inline text-[#A3A3A3]" aria-hidden="true">
              /
            </span>
            <span className="hidden md:inline font-medium text-[#6F6F6F] truncate">
              {locationMunicipality ? `${locationState} · ${locationMunicipality}` : shortName}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isOwnProperty && (
              <button
                type="button"
                onClick={() => scrollToSection("cotizador")}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-[#E11D48] hover:bg-[#BE123C] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Cotizar · ${price}</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={handleShare}
              aria-label="Copiar enlace del alojamiento"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#171717] bg-white border border-[#E5E5E5] hover:bg-[#F5F5F5] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              {shareCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Enlace copiado</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Compartir enlace</span>
                </>
              )}
            </button>

            {!isOwnProperty && (
              <button
                ref={favBtnRef}
                type="button"
                onClick={handleToggleFavorite}
                disabled={isTogglingFavorite}
                aria-label={isFavorite ? "Quitar de favoritos" : "Guardar en favoritos"}
                aria-pressed={isFavorite}
                className={`relative overflow-visible inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap will-change-transform cursor-pointer ${
                  isFavorite
                    ? "text-[#E11D48] bg-[#FFF1F2] border-[#FECDD3]"
                    : "text-[#171717] bg-white border-[#E5E5E5] hover:bg-[#F5F5F5]"
                }`}
              >
                <span className="relative inline-flex items-center justify-center">
                  <span
                    ref={favRingRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute w-5 h-5 rounded-full border-2 border-[#E11D48] opacity-0 will-change-transform"
                  />
                  <Heart
                    className={`relative z-10 w-3.5 h-3.5 will-change-transform ${
                      isFavorite ? "fill-[#E11D48] text-[#E11D48]" : ""
                    }`}
                  />
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((dotIdx) => (
                    <span
                      key={dotIdx}
                      ref={(el) => {
                        favParticlesRef.current[dotIdx] = el
                      }}
                      aria-hidden="true"
                      className={`pointer-events-none absolute z-20 w-2 h-2 rounded-full opacity-0 will-change-transform ${
                        dotIdx % 3 === 0
                          ? "bg-[#E11D48]"
                          : dotIdx % 3 === 1
                            ? "bg-[#FB7185]"
                            : "bg-amber-400"
                      }`}
                    />
                  ))}
                </span>
                <span className="hidden sm:inline">
                  {isFavorite ? "Guardado en favoritos" : "Guardar favorito"}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Encabezado principal */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#525252]">
              <span className="font-semibold text-[#171717]">{categoryLabel}</span>
              {isVerified && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Alojamiento verificado por TurisVE
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              {ratingValue !== null ? (
                <button
                  type="button"
                  onClick={() => scrollToSection("resenas")}
                  className="inline-flex items-center gap-1 font-semibold text-[#171717] hover:underline underline-offset-2 tabular-nums cursor-pointer"
                >
                  <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                  <span>{ratingValue.toFixed(1)}</span>
                  <span className="font-normal text-[#6F6F6F]">
                    ({reviewCountValue ?? 0}{" "}
                    {(reviewCountValue ?? 0) === 1 ? "reseña" : "reseñas"})
                  </span>
                </button>
              ) : (
                <span>Sin reseñas aún</span>
              )}
              <span aria-hidden="true">·</span>
              <span
                data-testid="property-leads-count"
                className="font-medium text-[#525252] tabular-nums"
              >
                Leads: {totalClicksValue !== null ? totalClicksValue : "—"}
              </span>
            </div>

            <h1 className="font-headline text-2xl sm:text-3xl font-extrabold text-[#171717] tracking-tight text-balance">
              {title}
            </h1>

            <p className="text-sm text-[#525252] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#E11D48] shrink-0" />
              <span>{fullAddress}</span>
            </p>
          </div>

          <div className="hidden lg:flex items-baseline gap-1.5 shrink-0 text-right">
            <span className="font-headline text-2xl font-extrabold text-[#171717] tabular-nums">
              ${price}
            </span>
            <span className="text-xs text-[#6F6F6F]">
              {currency} / noche · mín. {policies.min_nights}{" "}
              {policies.min_nights === 1 ? "noche" : "noches"}
            </span>
          </div>
        </header>

        {/* Galería Bento Mosaic animada con anime.js */}
        <PropertyGallery
          title={title}
          images={images}
          isVerified={isVerified}
          categoryLabel={categoryLabel}
          highlightTag={detail?.recommendation_tags?.[0]}
        />

        {/* Tira de 4 columnas: Ficha Rápida de Preparación y Capacidad */}
        <section
          aria-label="Resumen técnico de preparación para tu viaje"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {readinessSpecs.map((spec) => (
            <div
              key={spec.id}
              className="p-4 rounded-2xl bg-white border border-[#E5E5E5] flex items-start gap-3"
            >
              <div className="w-9 h-9 rounded-xl bg-[#F5F5F5] flex items-center justify-center shrink-0">
                {renderReadinessIcon(spec.id)}
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="text-[11px] font-semibold text-[#6F6F6F]">{spec.label}</p>
                <p className="text-sm font-bold text-[#171717] leading-snug">{spec.value}</p>
                <p className="text-xs text-[#525252] leading-snug">{spec.detail}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Barra de navegación rápida por secciones */}
        <nav
          aria-label="Secciones del alojamiento"
          className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-[#E5E5E5] scrollbar-none"
        >
          {SECTION_LINKS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className="px-3 py-2 text-xs font-semibold text-[#525252] hover:text-[#171717] hover:bg-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Layout 2 Columnas (8 cols contenido + 4 cols cotizador sticky) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Columna Principal */}
          <div className="lg:col-span-8 space-y-6">
            {/* 1. Resumen y Distribución */}
            <section
              id="resumen"
              className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E5E5E5] space-y-4 scroll-mt-24"
            >
              <div className="space-y-1">
                <h2 className="font-headline text-lg font-bold text-[#171717]">
                  Acerca de este alojamiento
                </h2>
                <p className="text-xs text-[#6F6F6F]">
                  Descripción verificada del entorno, distribución de espacios y tipo de experiencia
                </p>
              </div>

              <p className="text-[15px] text-[#333333] leading-relaxed">
                {detail?.description ||
                  "Alojamiento verificado en TurisVE equipado para una estadía cómoda y segura."}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-[#F0F0F0]">
                <div className="p-3 rounded-xl bg-[#FAFAFA] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#171717] tabular-nums">
                    <Users className="w-4 h-4 text-[#525252]" />
                    <span>{maxGuests} Huéspedes</span>
                  </div>
                  <p className="text-[11px] text-[#6F6F6F]">Capacidad máxima autorizada</p>
                </div>

                <div className="p-3 rounded-xl bg-[#FAFAFA] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#171717] tabular-nums">
                    <DoorOpen className="w-4 h-4 text-[#525252]" />
                    <span>
                      {bedroomsCount} {bedroomsCount === 1 ? "Habitación" : "Habitaciones"}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6F6F6F]">Dormitorios privados</p>
                </div>

                <div className="p-3 rounded-xl bg-[#FAFAFA] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#171717] tabular-nums">
                    <Bed className="w-4 h-4 text-[#525252]" />
                    <span>
                      {bedsCount} {bedsCount === 1 ? "Cama" : "Camas"}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6F6F6F]">Plazas disponibles para dormir</p>
                </div>

                <div className="p-3 rounded-xl bg-[#FAFAFA] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#171717] tabular-nums">
                    <Bath className="w-4 h-4 text-[#525252]" />
                    <span>
                      {bathsCount} {bathsCount === 1 ? "Baño" : "Baños"}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6F6F6F]">Baños completos equipados</p>
                </div>
              </div>
            </section>

            {/* 2. Infraestructura y Servicios Explicados */}
            <section
              id="infraestructura"
              className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E5E5E5] space-y-5 scroll-mt-24"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div className="space-y-1">
                  <h2 className="font-headline text-lg font-bold text-[#171717]">
                    Infraestructura y servicios verificados
                  </h2>
                  <p className="text-xs text-[#6F6F6F]">
                    Qué servicios críticos están confirmados y cuáles no están incluidos para evitar sorpresas al llegar
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#171717] tabular-nums whitespace-nowrap shrink-0">
                  {explainedAmenities.filter((a) => a.included).length} de{" "}
                  {explainedAmenities.length} disponibles
                </span>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-[#525252]">
                  Servicios esenciales de continuidad
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {essentialAmenities.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                        item.included
                          ? "bg-[#FAFAFA] border-[#E5E5E5]"
                          : "bg-white border-dashed border-[#E5E5E5] opacity-75"
                      }`}
                    >
                      <div className="w-8 h-8 rounded-lg bg-white border border-[#EAEAEA] flex items-center justify-center shrink-0 mt-0.5">
                        {renderAmenityIcon(item.id, item.included)}
                      </div>
                      <div className="min-w-0 space-y-0.5 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-bold ${
                              item.included ? "text-[#171717]" : "text-[#737373] line-through"
                            }`}
                          >
                            {item.label}
                          </span>
                          <span
                            className={`text-[11px] font-semibold shrink-0 ${
                              item.included ? "text-emerald-700" : "text-[#737373]"
                            }`}
                          >
                            {item.included ? "Incluido" : "No incluido"}
                          </span>
                        </div>
                        <p className="text-xs text-[#525252] leading-snug">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-[#F0F0F0]">
                <h3 className="text-xs font-bold text-[#525252]">Comodidades del espacio</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {comfortAmenities.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                        item.included
                          ? "bg-[#FAFAFA] border-[#E5E5E5]"
                          : "bg-white border-dashed border-[#E5E5E5] opacity-75"
                      }`}
                    >
                      <div className="w-8 h-8 rounded-lg bg-white border border-[#EAEAEA] flex items-center justify-center shrink-0 mt-0.5">
                        {renderAmenityIcon(item.id, item.included)}
                      </div>
                      <div className="min-w-0 space-y-0.5 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-bold ${
                              item.included ? "text-[#171717]" : "text-[#737373] line-through"
                            }`}
                          >
                            {item.label}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 ${
                              item.included ? "text-emerald-700" : "text-[#737373]"
                            }`}
                          >
                            {item.included ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Disponible</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3 h-3" />
                                <span>No disponible</span>
                              </>
                            )}
                          </span>
                        </div>
                        <p className="text-xs text-[#525252] leading-snug">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 3. Políticas */}
            <section
              id="normas"
              className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E5E5E5] space-y-4 scroll-mt-24"
            >
              <div className="space-y-1">
                <h2 className="font-headline text-lg font-bold text-[#171717]">
                  Normas de la posada y condiciones de estancia
                </h2>
                <p className="text-xs text-[#6F6F6F]">
                  Reglas establecidas por el anfitrión antes de confirmar tu llegada
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {explainedPolicies.map((pol) => (
                  <div
                    key={pol.id}
                    className="p-4 rounded-xl bg-[#FAFAFA] border border-[#EAEAEA] flex items-start gap-3"
                  >
                    <div className="w-8 h-8 rounded-lg bg-white border border-[#E5E5E5] flex items-center justify-center shrink-0 mt-0.5">
                      {renderPolicyIcon(pol.id)}
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-[11px] font-semibold text-[#6F6F6F]">{pol.label}</p>
                      <p className="text-xs font-bold text-[#171717]">{pol.statusText}</p>
                      <p className="text-xs text-[#525252] leading-snug">{pol.explanation}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. Anfitrión Verificado + Contacto Directo */}
            <section
              id="anfitrion"
              className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E5E5E5] space-y-4 scroll-mt-24"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  {hostAvatar ? (
                    <img
                      src={hostAvatar}
                      alt={hostName}
                      className="w-12 h-12 rounded-2xl object-cover shrink-0 border border-[#E5E5E5]"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-[#171717] text-white flex items-center justify-center font-headline font-bold text-base shrink-0">
                      {hostName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-semibold text-[#6F6F6F]">
                      Anfitrión responsable del alojamiento
                    </p>
                    <h2 className="font-headline text-lg font-bold text-[#171717] flex items-center gap-1.5">
                      <span>{hostName}</span>
                      {isHostVerified && (
                        <ShieldCheck
                          className="w-4 h-4 text-emerald-600 shrink-0"
                          aria-label="Anfitrión verificado"
                        />
                      )}
                    </h2>
                    <p className="text-xs text-[#525252]">
                      {isHostVerified
                        ? "Identidad, titularidad y canal oficial de WhatsApp verificados por TurisVE."
                        : "Anfitrión registrado en la plataforma TurisVE."}
                    </p>
                  </div>
                </div>

                {isOwnProperty ? (
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAFAFA] border border-[#E5E5E5] text-xs font-semibold text-[#525252] shrink-0">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Tu alojamiento
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleWhatsAppClick}
                    disabled={isTrackingClick}
                    className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isTrackingClick ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <MessageCircle className="w-4 h-4" />
                    )}
                    <span>Contactar por WhatsApp</span>
                  </button>
                )}
              </div>

              {/* Indicadores reales del anfitrión (oculta response_rate / response_time_text si vienen null) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#F0F0F0]">
                <div className="p-3 rounded-xl bg-[#FAFAFA] space-y-0.5">
                  <p className="text-[11px] font-semibold text-[#6F6F6F]">Reputación global</p>
                  {resolvedHostRating !== null ? (
                    <p className="text-sm font-bold text-[#171717] flex items-center gap-1 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                      <span>{resolvedHostRating.toFixed(1)}</span>
                      {resolvedHostReviewCount !== null && (
                        <span className="text-xs font-normal text-[#6F6F6F]">
                          ({resolvedHostReviewCount}{" "}
                          {resolvedHostReviewCount === 1 ? "reseña" : "reseñas"})
                        </span>
                      )}
                    </p>
                  ) : (
                    <p className="text-sm font-semibold text-[#6F6F6F]">Sin reseñas aún</p>
                  )}
                  <p className="text-[11px] text-[#525252]">Promedio en todos sus alojamientos</p>
                </div>

                {resolvedResponseRate && (
                  <div className="p-3 rounded-xl bg-[#FAFAFA] space-y-0.5">
                    <p className="text-[11px] font-semibold text-[#6F6F6F]">Tasa de respuesta</p>
                    <p className="text-sm font-bold text-[#171717] tabular-nums">
                      {resolvedResponseRate}
                    </p>
                    <p className="text-[11px] text-[#525252]">Mensajes atendidos por el anfitrión</p>
                  </div>
                )}

                {resolvedResponseTime && (
                  <div className="p-3 rounded-xl bg-[#FAFAFA] space-y-0.5">
                    <p className="text-[11px] font-semibold text-[#6F6F6F]">Tiempo de respuesta</p>
                    <p className="text-sm font-bold text-[#171717] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#525252]" />
                      <span>{resolvedResponseTime}</span>
                    </p>
                    <p className="text-[11px] text-[#525252]">Sin compromiso de pago al preguntar</p>
                  </div>
                )}
              </div>

              {whatsappConfirmation && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-900">
                  <span className="font-medium">{whatsappConfirmation}</span>
                  {onOpenMessages && (
                    <button
                      type="button"
                      onClick={onOpenMessages}
                      className="font-bold underline underline-offset-2 text-emerald-950 whitespace-nowrap cursor-pointer"
                    >
                      Abrir Mensajería ahora
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* 5. Reseñas en Vivo con Distribución + Grilla 2 Columnas */}
            <section
              id="resenas"
              className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E5E5E5] space-y-5 scroll-mt-24"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center pb-5 border-b border-[#F0F0F0]">
                <div className="md:col-span-5 space-y-1">
                  <h2 className="font-headline text-lg font-bold text-[#171717]">
                    Reseñas de huéspedes
                  </h2>
                  <p className="text-xs text-[#6F6F6F]">
                    Opiniones reales sobre atención, planta eléctrica, agua y calidad del descanso
                  </p>
                  <div className="pt-2 flex items-baseline gap-2">
                    <span
                      ref={overallRatingScoreRef}
                      className="inline-block font-headline text-3xl font-extrabold text-[#171717] tabular-nums will-change-transform"
                    >
                      {ratingValue !== null ? ratingValue.toFixed(1) : "—"}
                    </span>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              ratingValue !== null && s <= Math.round(ratingValue)
                                ? "fill-[#F59E0B] text-[#F59E0B]"
                                : "text-neutral-300"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] text-[#6F6F6F] tabular-nums">
                        {ratingValue !== null
                          ? `Basado en ${reviewCountValue ?? reviews.length} ${
                              (reviewCountValue ?? reviews.length) === 1 ? "opinión" : "opiniones"
                            }`
                          : "Sin reseñas aún"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Barras de distribución 5★ a 1★ */}
                <div className="md:col-span-7 space-y-1.5">
                  {ratingDistribution.map((row) => (
                    <div key={row.star} className="flex items-center gap-2.5 text-xs">
                      <span className="w-9 font-semibold text-[#525252] tabular-nums shrink-0">
                        {row.star} ★
                      </span>
                      <div className="flex-1 h-2 rounded-full bg-[#F0F0F0] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#171717] transition-all duration-300"
                          style={{ width: `${row.percent}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-[11px] text-[#6F6F6F] tabular-nums shrink-0">
                        {row.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lista de reseñas en grilla de 2 columnas */}
              {loadingReviews ? (
                <div className="flex items-center gap-2 text-xs text-[#6F6F6F] py-3">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Cargando reseñas...</span>
                </div>
              ) : reviews.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#FAFAFA] text-xs text-[#525252]">
                  Sin reseñas aún. Comparte tu experiencia abajo para ayudar a otros viajeros.
                </div>
              ) : (
                <div
                  ref={reviewsListRef}
                  data-testid="reviews-list"
                  className="grid grid-cols-1 md:grid-cols-2 gap-3"
                >
                  {reviews.map((rev) => {
                    const isNewlyAdded = highlightedReviewId === rev.id
                    const authorName = rev.user_name || "Huésped verificado"
                    return (
                      <article
                        key={rev.id}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-2.5 transition-colors duration-500 will-change-transform ${
                          isNewlyAdded
                            ? "bg-emerald-50/70 border-emerald-400 ring-2 ring-emerald-200/80"
                            : "bg-[#FAFAFA] border-[#EAEAEA]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {rev.user_avatar ? (
                              <img
                                src={rev.user_avatar}
                                alt={authorName}
                                className="w-8 h-8 rounded-full object-cover shrink-0"
                              />
                            ) : (
                              <div
                                className={`w-8 h-8 rounded-full text-white flex items-center justify-center text-xs font-bold shrink-0 ${
                                  isNewlyAdded ? "bg-emerald-600" : "bg-[#171717]"
                                }`}
                              >
                                {authorName.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs font-bold text-[#171717] truncate">
                                  {authorName}
                                </p>
                                {isNewlyAdded && (
                                  <span className="text-[10px] font-bold text-emerald-700">
                                    · Nueva
                                  </span>
                                )}
                              </div>
                              {rev.created_at && (
                                <p className="text-[11px] text-[#6F6F6F]">
                                  {new Date(rev.created_at).toLocaleDateString("es-VE", {
                                    year: "numeric",
                                    month: "short",
                                    day: "numeric",
                                  })}
                                </p>
                              )}
                            </div>
                          </div>
                          <span
                            data-review-star
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#171717] tabular-nums shrink-0 will-change-transform"
                          >
                            <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                            {typeof rev.rating === "number" ? rev.rating.toFixed(1) : "—"}
                          </span>
                        </div>
                        <p className="text-xs sm:text-[13px] text-[#333333] leading-relaxed">
                          {rev.comment}
                        </p>
                      </article>
                    )
                  })}
                </div>
              )}

              {/* Formulario para publicar reseña (oculto si el usuario es el dueño de esta posada) */}
              {!isOwnProperty && (
                <form
                  onSubmit={handleSubmitReview}
                  className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E5E5] space-y-3"
                >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label
                      htmlFor="review-comment-input"
                      className="block text-xs font-bold text-[#171717]"
                    >
                      Comparte tu experiencia sobre este alojamiento
                    </label>
                    <p className="text-[11px] text-[#6F6F6F]">
                      Tu calificación actualiza al instante el promedio del hospedaje y del anfitrión
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-0.5" role="group" aria-label="Calificación">
                      {[1, 2, 3, 4, 5].map((starNum) => (
                        <button
                          key={starNum}
                          type="button"
                          onClick={() => setReviewRating(starNum)}
                          aria-label={`Calificar con ${starNum} estrellas`}
                          className="p-1 cursor-pointer transition-transform active:scale-95"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              starNum <= reviewRating
                                ? "fill-[#F59E0B] text-[#F59E0B]"
                                : "text-neutral-300"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <span className="text-xs font-semibold text-[#171717] whitespace-nowrap">
                      {reviewRating}/5 · {getStarRatingLabel(reviewRating)}
                    </span>
                  </div>
                </div>

                <textarea
                  id="review-comment-input"
                  rows={2}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  disabled={submittingReview}
                  placeholder="Ej: La planta eléctrica cubrió los aires sin fallas, excelente presión de agua y buena señal Starlink..."
                  className="w-full rounded-xl bg-white border border-[#E5E5E5] px-3.5 py-2.5 text-sm text-[#171717] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#E11D48] resize-none"
                />

                {reviewFeedback && (
                  <div
                    ref={reviewFeedbackRef}
                    className={`p-2.5 rounded-xl text-xs font-medium border flex items-center gap-2 will-change-transform ${
                      reviewFeedback.type === "success"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : "bg-rose-50 border-rose-200 text-rose-800"
                    }`}
                  >
                    {reviewFeedback.type === "success" && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    <span>{reviewFeedback.text}</span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[#6F6F6F]">
                    Menciona servicios verificados para ayudar a futuros viajeros.
                  </span>
                  <button
                    ref={reviewSubmitBtnRef}
                    type="submit"
                    disabled={submittingReview || (!reviewComment.trim() && !reviewJustPublished)}
                    className={`px-4 py-2 rounded-xl text-white text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 will-change-transform ${
                      reviewJustPublished
                        ? "bg-emerald-600 cursor-default"
                        : "bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-45 cursor-pointer"
                    }`}
                  >
                    {submittingReview ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : reviewJustPublished ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : null}
                    <span>{reviewJustPublished ? "¡Reseña publicada!" : "Publicar reseña"}</span>
                  </button>
                </div>
              </form>
              )}
            </section>

            {/* 6. Ubicación y Referencias */}
            <section
              id="ubicacion"
              className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E5E5E5] space-y-4 scroll-mt-24"
            >
              <div className="space-y-1">
                <h2 className="font-headline text-lg font-bold text-[#171717]">
                  Ubicación y referencia de llegada
                </h2>
                <p className="text-xs text-[#6F6F6F]">
                  Zona exacta validada del destino y coordenadas GPS para planificar tu ruta
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                <div className="md:col-span-7 relative min-h-[210px] bg-[#F4F4F5] rounded-xl border border-[#E5E5E5] overflow-hidden flex flex-col items-center justify-center p-5 text-center">
                  <svg
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full opacity-40 pointer-events-none"
                    viewBox="0 0 600 240"
                    preserveAspectRatio="none"
                  >
                    <path d="M0,180 Q150,120 300,150 T600,90" fill="none" stroke="#D4D4D8" strokeWidth="2" />
                    <path d="M0,210 Q180,150 340,175 T600,130" fill="none" stroke="#D4D4D8" strokeWidth="1.5" />
                    <path d="M0,80 Q200,40 380,95 T600,50" fill="none" stroke="#E4E4E7" strokeWidth="1.5" />
                    <circle cx="300" cy="120" r="54" fill="none" stroke="#FDA4AF" strokeDasharray="4 4" strokeWidth="1.5" />
                  </svg>

                  <div className="relative z-10 w-10 h-10 rounded-full bg-[#FFF1F2] border border-[#FECDD3] flex items-center justify-center mb-2">
                    <Compass className="w-5 h-5 text-[#E11D48]" />
                  </div>
                  <p className="relative z-10 text-xs font-bold text-[#171717] max-w-sm">
                    {shortName}
                  </p>
                  <p className="relative z-10 mt-1 text-[11px] text-[#525252] font-mono tabular-nums">
                    GPS: {latitude.toFixed(4)}, {longitude.toFixed(4)}
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyGps}
                    className="relative z-10 mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E5E5] hover:bg-[#FAFAFA] text-xs font-semibold text-[#171717] transition-colors cursor-pointer"
                  >
                    {gpsCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Coordenadas copiadas</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar coordenadas GPS</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="md:col-span-5 p-4 rounded-xl bg-[#FAFAFA] border border-[#EAEAEA] flex flex-col justify-between gap-3 text-xs">
                  <div className="space-y-3">
                    <div>
                      <p className="text-[11px] font-semibold text-[#6F6F6F]">Estado y zona</p>
                      <p className="font-bold text-[#171717] mt-0.5">
                        {locationMunicipality
                          ? `${locationMunicipality}, ${locationState}`
                          : shortName}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-[#6F6F6F]">Dirección referencial</p>
                      <p className="text-[#333333] leading-snug mt-0.5">{fullAddress}</p>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-[#E5E5E5] text-[11px] text-[#525252] leading-snug">
                    Al solicitar reserva o escribir al anfitrión recibirás indicaciones exactas de acceso, punto de encuentro y horario de check-in.
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Columna Lateral Sticky: Panel de Anfitrión si es su propia posada, o Cotizador si es turista */}
          <aside
            id="cotizador"
            className="lg:col-span-4 lg:sticky lg:top-20 self-start scroll-mt-24 space-y-3"
          >
            {isOwnProperty ? (
              <div className="p-5 sm:p-6 border border-[#E5E5E5] rounded-2xl shadow-sm space-y-4 bg-white">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#F0F0F0]">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wide text-emerald-700">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Vista de tu publicación
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span className="font-headline text-3xl font-extrabold text-[#171717] tabular-nums">
                        ${price}
                      </span>
                      <span className="text-xs text-[#6F6F6F]">/ noche ({currency})</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#EAEAEA] space-y-0.5">
                    <p className="text-[10px] font-mono font-bold uppercase text-[#6F6F6F]">
                      Leads recibidos
                    </p>
                    <p className="text-lg font-extrabold text-[#171717] tabular-nums">
                      {totalClicksValue !== null ? totalClicksValue : "—"}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FAFAFA] border border-[#EAEAEA] space-y-0.5">
                    <p className="text-[10px] font-mono font-bold uppercase text-[#6F6F6F]">
                      Reputación
                    </p>
                    <p className="text-sm font-bold text-[#171717] tabular-nums pt-0.5">
                      {ratingValue !== null ? `★ ${ratingValue.toFixed(1)}` : "Sin reseñas aún"}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-[#525252] leading-relaxed">
                  Estás viendo tu propio alojamiento tal como aparece en el catálogo público. Las opciones de reserva, contacto y reseña están ocultas para el propietario.
                </p>
              </div>
            ) : (
            <>
            <div className="p-5 sm:p-6 border border-[#E5E5E5] rounded-2xl shadow-sm space-y-4 bg-white">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#F0F0F0]">
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-headline text-3xl font-extrabold text-[#171717] tabular-nums">
                      ${price}
                    </span>
                    <span className="text-xs text-[#6F6F6F]">/ noche ({currency})</span>
                  </div>
                  <p className="text-[11px] text-[#525252] mt-0.5">
                    Estancia mínima: {policies.min_nights}{" "}
                    {policies.min_nights === 1 ? "noche" : "noches"} · Hasta {maxGuests} huéspedes
                  </p>
                </div>
                {ratingValue !== null && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#171717] tabular-nums shrink-0 pt-1">
                    <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                    {ratingValue.toFixed(1)}
                  </span>
                )}
              </div>

              {/* Atajos rápidos de fechas */}
              {!bookingSuccess && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#525252]">
                    Cotizar rápido con fechas sugeridas
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {quickPresets.map((preset) => {
                      const isSelected =
                        checkIn === preset.checkIn && checkOut === preset.checkOut
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setCheckIn(preset.checkIn)
                            setCheckOut(preset.checkOut)
                            setBookingError(null)
                          }}
                          className={`px-2 py-2 rounded-xl border text-[11px] font-semibold transition-colors text-center leading-tight cursor-pointer ${
                            isSelected
                              ? "bg-[#171717] text-white border-[#171717]"
                              : "bg-[#FAFAFA] text-[#171717] border-[#E5E5E5] hover:bg-[#F0F0F0]"
                          }`}
                        >
                          {preset.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Selector de fechas y huéspedes */}
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2 p-3 bg-[#FAFAFA] rounded-xl border border-[#E5E5E5] text-xs">
                  <div>
                    <label
                      htmlFor="booking-checkin"
                      className="block font-mono text-[10px] font-bold text-[#6F6F6F] uppercase mb-1"
                    >
                      Llegada
                    </label>
                    <input
                      id="booking-checkin"
                      type="date"
                      min={today}
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                      disabled={bookingSuccess}
                      className="w-full bg-transparent font-semibold text-[#171717] outline-none"
                    />
                  </div>
                  <div className="border-l border-[#E5E5E5] pl-2.5">
                    <label
                      htmlFor="booking-checkout"
                      className="block font-mono text-[10px] font-bold text-[#6F6F6F] uppercase mb-1"
                    >
                      Salida
                    </label>
                    <input
                      id="booking-checkout"
                      type="date"
                      min={checkIn || today}
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      disabled={bookingSuccess}
                      className="w-full bg-transparent font-semibold text-[#171717] outline-none"
                    />
                  </div>
                </div>

                <div className="p-3 bg-[#FAFAFA] rounded-xl border border-[#E5E5E5] text-xs">
                  <label
                    htmlFor="booking-guests"
                    className="block font-mono text-[10px] font-bold text-[#6F6F6F] uppercase mb-1"
                  >
                    Cantidad de huéspedes
                  </label>
                  <select
                    id="booking-guests"
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    disabled={bookingSuccess}
                    className="w-full bg-transparent font-semibold text-[#171717] outline-none"
                  >
                    {Array.from({ length: maxGuests }, (_, i) => i + 1).map((num) => (
                      <option key={num} value={num}>
                        {num} {num === 1 ? "huésped" : "huéspedes"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {loadingQuote && !bookingSuccess && (
                <div className="flex items-center justify-center gap-2 py-2 text-xs text-[#6F6F6F]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#171717]" />
                  <span>Calculando cotización...</span>
                </div>
              )}

              {quoteError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
                  {quoteError}
                </div>
              )}

              {bookingError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
                  {bookingError}
                </div>
              )}

              {bookingSuccess && (
                <div
                  ref={bookingSuccessCardRef}
                  className="relative overflow-visible p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-xl space-y-2.5 will-change-transform"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center justify-center"
                  >
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((idx) => (
                      <span
                        key={idx}
                        ref={(el) => {
                          bookingCelebrationDotsRef.current[idx] = el
                        }}
                        className={`absolute w-2 h-2 rounded-full opacity-0 will-change-transform ${
                          idx % 3 === 0
                            ? "bg-emerald-500"
                            : idx % 3 === 1
                              ? "bg-amber-400"
                              : "bg-teal-400"
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2.5 font-bold">
                    <div className="relative flex items-center justify-center shrink-0">
                      <span
                        ref={bookingSuccessRingRef}
                        aria-hidden="true"
                        className="pointer-events-none absolute w-7 h-7 rounded-full border-2 border-emerald-500 opacity-0 will-change-transform"
                      />
                      <div
                        ref={bookingSuccessBadgeRef}
                        className="relative z-10 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center will-change-transform"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                    </div>
                    <div>
                      <p className="text-emerald-950 font-bold leading-tight">
                        ¡Solicitud enviada por WhatsApp!
                      </p>
                      <p className="text-[11px] font-medium text-emerald-700">
                        Cotización lista para {nights} {nights === 1 ? "noche" : "noches"}
                      </p>
                    </div>
                  </div>
                  <p data-booking-step className="text-emerald-800 leading-snug">
                    Abrimos la conversación directa con {hostName} para coordinar tu llegada.
                  </p>
                  <div data-booking-step className="flex items-center gap-3 pt-0.5">
                    {onOpenTrips && (
                      <button
                        type="button"
                        onClick={onOpenTrips}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors cursor-pointer"
                      >
                        Ver mis viajes
                      </button>
                    )}
                    {onOpenMessages && (
                      <button
                        type="button"
                        onClick={onOpenMessages}
                        className="text-emerald-950 font-bold underline underline-offset-2 cursor-pointer"
                      >
                        Ir al chat
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Desglose financiero animado */}
              {quoteData && !loadingQuote && (
                <div
                  ref={quoteBoxRef}
                  className="p-3.5 rounded-xl bg-[#FAFAFA] border border-[#EAEAEA] space-y-2 text-xs text-[#525252] tabular-nums will-change-transform"
                >
                  <div className="flex justify-between">
                    <span>
                      ${price} × {nights} {nights === 1 ? "noche" : "noches"}
                    </span>
                    <span className="font-semibold text-[#171717]">${quoteData.subtotal}</span>
                  </div>
                  {quoteData.service_fee > 0 && (
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span>Tarifa de servicio TurisVE</span>
                        <p className="text-[10px] text-[#737373]">
                          Cubre verificación del alojamiento y soporte
                        </p>
                      </div>
                      <span className="font-semibold text-[#171717] shrink-0">
                        ${quoteData.service_fee}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-[#171717] pt-2 border-t border-[#E5E5E5] text-sm">
                    <span>Total estimado</span>
                    <span>
                      ${quoteData.total_amount} {currency}
                    </span>
                  </div>
                </div>
              )}

              {/* Botón principal con transición animada */}
              <div className="space-y-2">
                <button
                  ref={bookingBtnRef}
                  type="button"
                  disabled={
                    nights < policies.min_nights || isSubmitting || loadingQuote || bookingSuccess
                  }
                  onClick={handleBooking}
                  className={`w-full py-3 px-4 text-sm font-bold rounded-xl transition-colors duration-300 flex items-center justify-center gap-2 will-change-transform ${
                    bookingSuccess
                      ? "bg-emerald-600 text-white shadow-sm cursor-default"
                      : nights >= policies.min_nights && !isSubmitting && !loadingQuote
                        ? "bg-[#E11D48] text-white hover:bg-[#BE123C] cursor-pointer"
                        : "bg-[#EAEAEA] text-[#737373] cursor-not-allowed"
                  }`}
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {bookingSuccess && (
                    <span data-booking-check className="inline-flex items-center will-change-transform">
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                  )}
                  <span>
                    {bookingSuccess
                      ? "Solicitud Enviada"
                      : nights >= policies.min_nights
                        ? `Solicitar reserva ($${totalPrice} ${currency})`
                        : `Elige fechas (mín. ${policies.min_nights} ${
                            policies.min_nights === 1 ? "noche" : "noches"
                          })`}
                  </span>
                </button>

                <p className="text-[11px] text-[#6F6F6F] text-center leading-snug">
                  {bookingSuccess
                    ? "¡Todo listo! Tu anfitrión ya recibió tu solicitud por WhatsApp."
                    : "Sin cobro inmediato. Al confirmar se abre el canal oficial con el anfitrión."}
                </p>
              </div>

              {!bookingSuccess && (
                <div className="pt-3 border-t border-[#F0F0F0] flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#525252]">¿Dudas antes de reservar?</span>
                  <button
                    type="button"
                    onClick={handleWhatsAppClick}
                    disabled={isTrackingClick}
                    className="font-bold text-emerald-700 hover:text-emerald-800 underline underline-offset-2 whitespace-nowrap cursor-pointer"
                  >
                    Consultar al anfitrión
                  </button>
                </div>
              )}
            </div>

            {/* Guía breve */}
            <div className="p-4 rounded-2xl bg-white border border-[#E5E5E5] space-y-2.5 text-xs">
              <p className="font-bold text-[#171717]">Cómo funciona tu solicitud</p>
              <ol className="space-y-2 text-[#525252]">
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#F5F5F5] text-[#171717] font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>Elige fechas o usa un atajo sugerido para ver el total exacto en USD.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#F5F5F5] text-[#171717] font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>Generamos la conversación y el enlace directo con tu cotización.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#F5F5F5] text-[#171717] font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>Coordinas llegada y pago directo con {hostName} por WhatsApp.</span>
                </li>
              </ol>
            </div>
            </>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}
