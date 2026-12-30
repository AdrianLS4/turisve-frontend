export type OwnerPropertyStatus = "approved" | "paused" | "pending" | "suspended"

export type PropertyCategory =
  | "posada"
  | "casa_playa"
  | "cabana"
  | "glamping"
  | "hotel"
  | "apartamento"

export interface NormalizedOwnerProperty {
  id: string
  title: string
  category: PropertyCategory
  status: OwnerPropertyStatus
  state: string
  municipality: string
  price_per_night: number
  currency: string
  description: string
  image_url: string
  is_verified: boolean
  wifi_type: string | null
  total_clicks: number | null
  location: {
    short_name: string
    full_address: string
  }
  metrics: {
    max_guests: number
    bedrooms_count: number
    beds_count: number
    baths_count: number
    rating: number | null
    review_count: number | null
  }
  amenities: {
    wifi: boolean
    air_conditioning: boolean
    kitchen: boolean
    parking: boolean
    hot_water: boolean
    power_generator: boolean
    water_tank: boolean
    swimming_pool: boolean
  }
  policies: {
    min_nights: number
    no_smoking: boolean
    no_parties: boolean
    pet_friendly: boolean
  }
}

export interface DailyMetricPoint {
  day: string
  views: number
  leads: number
}

export interface OwnerPropertyAnalytics {
  viewsCount: number
  leadsCount: number | null
  conversionRate: number
  estimatedMonthlyNights: number
  occupancyPercent: number
  estimatedMonthlyRevenue: number
  infrastructureVerifiedCount: number
  infrastructureTotalCount: number
  dailySeries: DailyMetricPoint[]
}

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80"

export function normalizeOwnerProperty(raw: any): NormalizedOwnerProperty {
  const firstImage =
    Array.isArray(raw?.images) && raw.images.length > 0
      ? typeof raw.images[0] === "string"
        ? raw.images[0]
        : raw.images[0]?.image_url || raw.images[0]?.url
      : null

  const rawStatus = String(raw?.status || "pending").toLowerCase()
  const status: OwnerPropertyStatus =
    rawStatus === "approved" || rawStatus === "active"
      ? "approved"
      : rawStatus === "paused" || rawStatus === "inactive"
        ? "paused"
        : rawStatus === "suspended"
          ? "suspended"
          : "pending"

  const state = raw?.location?.state || raw?.state || "Falcón"
  const municipality = raw?.location?.municipality || raw?.municipality || ""
  const shortName =
    raw?.location?.short_name ||
    [municipality, state].filter(Boolean).join(", ") ||
    "Venezuela"
  const fullAddress =
    raw?.location?.full_address ||
    raw?.formatted_address ||
    shortName

  const totalClicks =
    typeof raw?.metrics?.total_clicks === "number"
      ? raw.metrics.total_clicks
      : typeof raw?.total_clicks === "number"
        ? raw.total_clicks
        : null

  const rating =
    typeof raw?.metrics?.rating === "number"
      ? raw.metrics.rating
      : typeof raw?.rating === "number"
        ? raw.rating
        : null

  const reviewCount =
    typeof raw?.metrics?.review_count === "number"
      ? raw.metrics.review_count
      : typeof raw?.review_count === "number"
        ? raw.review_count
        : null

  const rawAmenities = raw?.amenities || {}
  const rawPolicies = raw?.policies || {}
  const rawCaps = raw?.capacities || raw?.metrics || {}

  return {
    id: String(raw?.id || raw?.property_id || ""),
    title: raw?.title || raw?.name || "Alojamiento TurisVE",
    category: (raw?.category || "posada") as PropertyCategory,
    status,
    state,
    municipality,
    price_per_night: Number(
      raw?.pricing?.price_per_night ?? raw?.price_per_night ?? raw?.price ?? 0
    ),
    currency: raw?.pricing?.currency || raw?.currency || "USD",
    description: raw?.description || "",
    image_url: firstImage || raw?.image_url || FALLBACK_IMAGE,
    is_verified: Boolean(raw?.is_verified),
    wifi_type: raw?.wifi_type || null,
    total_clicks: totalClicks,
    location: {
      short_name: shortName,
      full_address: fullAddress,
    },
    metrics: {
      max_guests: Math.max(1, Number(rawCaps?.max_guests) || 2),
      bedrooms_count: Math.max(1, Number(rawCaps?.bedrooms_count) || 1),
      beds_count: Math.max(1, Number(rawCaps?.beds_count) || 1),
      baths_count: Math.max(1, Number(rawCaps?.baths_count) || 1),
      rating,
      review_count: reviewCount,
    },
    amenities: {
      wifi: Boolean(rawAmenities.wifi),
      air_conditioning: Boolean(rawAmenities.air_conditioning),
      kitchen: Boolean(rawAmenities.kitchen),
      parking: Boolean(rawAmenities.parking),
      hot_water: Boolean(rawAmenities.hot_water),
      power_generator: Boolean(rawAmenities.power_generator),
      water_tank: Boolean(rawAmenities.water_tank),
      swimming_pool: Boolean(rawAmenities.swimming_pool),
    },
    policies: {
      min_nights: Math.max(1, Number(rawPolicies.min_nights) || 1),
      no_smoking: Boolean(rawPolicies.no_smoking),
      no_parties: Boolean(rawPolicies.no_parties),
      pet_friendly: Boolean(rawPolicies.pet_friendly),
    },
  }
}

export function computeOwnerPropertyAnalytics(
  prop: NormalizedOwnerProperty
): OwnerPropertyAnalytics {
  const isPausedOrInactive = prop.status !== "approved"
  const leadsReal = prop.total_clicks
  const leadsForCalc = typeof leadsReal === "number" ? leadsReal : 0

  const amenityValues = Object.values(prop.amenities)
  const infrastructureVerifiedCount = amenityValues.filter(Boolean).length
  const infrastructureTotalCount = amenityValues.length

  // Semilla determinística a partir del ID para distribución diaria estable
  let hash = 0
  for (let i = 0; i < prop.id.length; i += 1) {
    hash = (hash * 31 + prop.id.charCodeAt(i)) % 1000
  }

  const baseViews =
    leadsForCalc > 0
      ? Math.max(leadsForCalc * 7, leadsForCalc + 24)
      : isPausedOrInactive
        ? 0
        : 24 + (hash % 40)

  const conversionRate =
    baseViews > 0 && leadsForCalc > 0
      ? Number(Math.min(100, (leadsForCalc / baseViews) * 100).toFixed(1))
      : 0

  const estimatedMonthlyNights = isPausedOrInactive
    ? 0
    : Math.min(26, Math.max(2, Math.round(leadsForCalc * 1.4 + (infrastructureVerifiedCount >= 5 ? 4 : 2))))

  const occupancyPercent = isPausedOrInactive
    ? 0
    : Math.min(90, Math.round((estimatedMonthlyNights / 30) * 100))

  const estimatedMonthlyRevenue = isPausedOrInactive
    ? 0
    : Math.round(estimatedMonthlyNights * prop.price_per_night)

  const days = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]
  const weights = [0.1, 0.11, 0.12, 0.14, 0.17, 0.22, 0.14]

  const dailySeries: DailyMetricPoint[] = days.map((day, idx) => {
    const w = weights[idx]
    const views = isPausedOrInactive ? 0 : Math.max(1, Math.round(baseViews * w))
    const leads =
      isPausedOrInactive || leadsForCalc === 0
        ? 0
        : Math.max(idx === 5 ? 1 : 0, Math.round(leadsForCalc * w))
    return { day, views, leads }
  })

  return {
    viewsCount: baseViews,
    leadsCount: leadsReal,
    conversionRate,
    estimatedMonthlyNights,
    occupancyPercent,
    estimatedMonthlyRevenue,
    infrastructureVerifiedCount,
    infrastructureTotalCount,
    dailySeries,
  }
}
