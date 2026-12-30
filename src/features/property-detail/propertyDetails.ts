export interface QuickDatePreset {
  id: string
  label: string
  nights: number
  checkIn: string
  checkOut: string
}

export interface RatingDistributionRow {
  star: number
  count: number
  percent: number
}

export interface ReadinessSpec {
  id: "capacity" | "power" | "water" | "wifi"
  label: string
  value: string
  detail: string
  tone: "positive" | "warning" | "neutral"
}

export interface ExplainedAmenity {
  id: string
  label: string
  description: string
  included: boolean
  category: "essential" | "comfort"
}

export interface ExplainedPolicy {
  id: string
  label: string
  statusText: string
  explanation: string
  allowed: boolean
}

function formatLocalIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function buildQuickDatePresets(
  minNights: number,
  baseDate: Date = new Date()
): QuickDatePreset[] {
  const min = Math.max(1, minNights || 1)
  const midNights = Math.max(min + 1, 3)
  const longNights = Math.max(midNights + 2, 5)

  const configs = [
    { id: "min", label: `${min} ${min === 1 ? "noche" : "noches"} (mín.)`, offset: 3, nights: min },
    { id: "mid", label: `Escapada ${midNights} noches`, offset: 7, nights: midNights },
    { id: "long", label: `Semana ${longNights} noches`, offset: 14, nights: longNights },
  ]

  return configs.map((cfg) => {
    const start = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + cfg.offset)
    const end = new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate() + cfg.offset + cfg.nights
    )
    return {
      id: cfg.id,
      label: cfg.label,
      nights: cfg.nights,
      checkIn: formatLocalIsoDate(start),
      checkOut: formatLocalIsoDate(end),
    }
  })
}

export function buildRatingDistribution(
  reviews: Array<{ rating?: number | null }>
): RatingDistributionRow[] {
  const total = reviews.length
  return [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => Math.round(Number(r.rating || 0)) === star).length
    const percent = total > 0 ? Math.round((count / total) * 100) : 0
    return { star, count, percent }
  })
}

export function getStarRatingLabel(rating: number): string {
  const labels: Record<number, string> = {
    1: "Muy deficiente",
    2: "Por mejorar",
    3: "Aceptable",
    4: "Muy buena estancia",
    5: "Excelente experiencia",
  }
  return labels[rating] || "Excelente experiencia"
}

export function buildReadinessSpecs(property: any): ReadinessSpec[] {
  const metrics = property?.metrics || property?.capacities || {}
  const amenities = property?.amenities || {}
  const power_plant = property?.power_plant
  const wifi_type = property?.wifi_type

  const maxGuests = metrics.max_guests ?? 4
  const bedroomsCount = metrics.bedrooms_count ?? 1
  const bedsCount = metrics.beds_count ?? 1
  const bathsCount = metrics.baths_count ?? 1

  const powerSpec: ReadinessSpec =
    amenities.power_generator && power_plant === "total"
      ? {
          id: "power",
          label: "Respaldo eléctrico",
          value: "Planta 100% total",
          detail: "Cubre aires, luces y equipos sin cortes",
          tone: "positive",
        }
      : amenities.power_generator
        ? {
            id: "power",
            label: "Respaldo eléctrico",
            value: "Planta eléctrica",
            detail: "Mantiene iluminación, agua y equipos activos",
            tone: "positive",
          }
        : {
            id: "power",
            label: "Respaldo eléctrico",
            value: "Red eléctrica local",
            detail: "Sin planta generadora propia declarada",
            tone: "neutral",
          }

  const waterSpec: ReadinessSpec = amenities.water_tank
    ? {
        id: "water",
        label: "Suministro de agua",
        value: "Agua continua 24/7",
        detail: "Tanque propio con bombeo presurizado",
        tone: "positive",
      }
    : {
        id: "water",
        label: "Suministro de agua",
        value: "Servicio regular",
        detail: "Depende del suministro municipal local",
        tone: "neutral",
      }

  const wifiSpec: ReadinessSpec =
    amenities.wifi && wifi_type === "starlink"
      ? {
          id: "wifi",
          label: "Conectividad",
          value: "Internet Starlink",
          detail: "Alta estabilidad para videollamadas y teletrabajo",
          tone: "positive",
        }
      : amenities.wifi && wifi_type === "fiber"
        ? {
            id: "wifi",
            label: "Conectividad",
            value: "Fibra óptica",
            detail: "Conexión rápida y simétrica para trabajar",
            tone: "positive",
          }
        : amenities.wifi
          ? {
              id: "wifi",
              label: "Conectividad",
              value: "Wi-Fi disponible",
              detail: "Ideal para mensajería y navegación diaria",
              tone: "warning",
            }
          : {
              id: "wifi",
              label: "Conectividad",
              value: "Sin Wi-Fi",
              detail: "Desconexión digital; señal móvil según operadora",
              tone: "neutral",
            }

  return [
    {
      id: "capacity",
      label: "Capacidad total",
      value: `Hasta ${maxGuests} ${maxGuests === 1 ? "huésped" : "huéspedes"}`,
      detail: `${bedroomsCount} hab · ${bedsCount} camas · ${bathsCount} baños`,
      tone: "neutral",
    },
    powerSpec,
    waterSpec,
    wifiSpec,
  ]
}

export function buildExplainedAmenities(property: any): ExplainedAmenity[] {
  const amenities = property?.amenities || {}
  const power_plant = property?.power_plant
  const wifi_type = property?.wifi_type

  return [
    {
      id: "power_generator",
      label:
        amenities.power_generator && power_plant === "total"
          ? "Planta eléctrica 100% total"
          : amenities.power_generator
            ? "Planta eléctrica operativa"
            : "Planta eléctrica",
      description:
        amenities.power_generator && power_plant === "total"
          ? "Transferencia automática que respalda habitaciones, climatización y áreas comunes."
          : amenities.power_generator
            ? "Respaldo para circuitos esenciales: iluminación, carga de equipos e internet."
            : "No cuenta con planta generadora propia en este alojamiento.",
      included: Boolean(amenities.power_generator),
      category: "essential",
    },
    {
      id: "water_tank",
      label: "Tanque de agua continuo 24/7",
      description: amenities.water_tank
        ? "Reserva propia de alta capacidad para garantizar presión constante todo el día."
        : "No dispone de tanque de reserva independiente verificado.",
      included: Boolean(amenities.water_tank),
      category: "essential",
    },
    {
      id: "wifi",
      label:
        amenities.wifi && wifi_type === "starlink"
          ? "Internet satelital Starlink"
          : amenities.wifi && wifi_type === "fiber"
            ? "Fibra óptica de alta velocidad"
            : "Conexión Wi-Fi",
      description:
        amenities.wifi && wifi_type === "starlink"
          ? "Antena satelital activa incluso en zonas costeras o de montaña remota."
          : amenities.wifi && wifi_type === "fiber"
            ? "Baja latencia recomendada para reuniones en video y trabajo remoto."
            : amenities.wifi
              ? "Cobertura inalámbrica en áreas principales para navegación y mensajería."
              : "Este alojamiento no incluye red Wi-Fi.",
      included: Boolean(amenities.wifi),
      category: "essential",
    },
    {
      id: "air_conditioning",
      label: "Aire acondicionado",
      description: amenities.air_conditioning
        ? "Climatización activa en dormitorios para descansar fresco durante el día y la noche."
        : "Clima natural de montaña o ventilación natural sin equipo de aire acondicionado.",
      included: Boolean(amenities.air_conditioning),
      category: "essential",
    },
    {
      id: "swimming_pool",
      label: "Piscina",
      description: amenities.swimming_pool
        ? "Acceso habilitado a piscina para huéspedes dentro del alojamiento."
        : "No incluye piscina en las instalaciones.",
      included: Boolean(amenities.swimming_pool),
      category: "comfort",
    },
    {
      id: "kitchen",
      label: "Cocina equipada",
      description: amenities.kitchen
        ? "Utensilios, nevera y área de preparación disponibles para tus comidas."
        : "No incluye cocina de uso libre para huéspedes.",
      included: Boolean(amenities.kitchen),
      category: "comfort",
    },
    {
      id: "parking",
      label: "Estacionamiento privado",
      description: amenities.parking
        ? "Puesto resguardado para vehículos dentro o frente a la propiedad."
        : "Sin estacionamiento vehicular privado (acceso peatonal o traslado marítimo).",
      included: Boolean(amenities.parking),
      category: "comfort",
    },
    {
      id: "hot_water",
      label: "Agua caliente",
      description: amenities.hot_water
        ? "Duchas equipadas con calentador de agua disponible en los baños."
        : "Agua a temperatura ambiente en duchas.",
      included: Boolean(amenities.hot_water),
      category: "comfort",
    },
  ]
}

export function buildExplainedPolicies(property: any): ExplainedPolicy[] {
  const policies = property?.policies || {}
  const min = Math.max(1, Number(policies.min_nights) || 1)

  return [
    {
      id: "min_nights",
      label: "Estancia mínima",
      statusText: `${min} ${min === 1 ? "noche" : "noches"}`,
      explanation: `El anfitrión requiere al menos ${min} ${
        min === 1 ? "noche" : "noches"
      } consecutivas para activar el cotizador y confirmar tu reserva.`,
      allowed: true,
    },
    {
      id: "pets",
      label: "Mascotas",
      statusText: policies.pet_friendly ? "Se aceptan mascotas" : "No se permiten mascotas",
      explanation: policies.pet_friendly
        ? "Espacio Pet Friendly: puedes viajar con tu compañero avisando al anfitrión al reservar."
        : "Para preservar tranquilidad y alergias, no se admiten animales dentro del alojamiento.",
      allowed: Boolean(policies.pet_friendly),
    },
    {
      id: "parties",
      label: "Fiestas y eventos",
      statusText: policies.no_parties ? "No permitidos" : "Consultar con anfitrión",
      explanation: policies.no_parties
        ? "Ambiente orientado al descanso familiar; no se permiten reuniones ruidosas ni eventos."
        : "Se permiten celebraciones moderadas coordinando horario y aforo con el anfitrión.",
      allowed: !policies.no_parties,
    },
    {
      id: "smoking",
      label: "Política de humo",
      statusText: policies.no_smoking ? "Espacio libre de humo" : "Permitido en exteriores",
      explanation: policies.no_smoking
        ? "Prohibido fumar en habitaciones y áreas cerradas para mantener el ambiente limpio."
        : "Solo permitido en terrazas o jardines abiertos, nunca dentro de habitaciones.",
      allowed: !policies.no_smoking,
    },
  ]
}
