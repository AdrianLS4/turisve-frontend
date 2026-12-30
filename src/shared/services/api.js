import axios from 'axios'
import { supabase } from '../lib/supabase'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://turisve-app.onrender.com'

const api = axios.create({
  baseURL: API_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

// Interceptor: siempre adjunta Authorization: Bearer <jwt> cuando hay sesión activa (Sección 1.1)
api.interceptors.request.use(
  async (config) => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      const token =
        session?.access_token ||
        (typeof window !== 'undefined' ? localStorage.getItem('sb-access-token') : null)

      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`
      }
    } catch (error) {
      console.error('Error al obtener token de Supabase:', error)
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Interceptor de respuesta: backoff controlado en 503 Service Unavailable solo para GET (Sección 1.3)
// Nunca reintenta 429 ni mutaciones (POST/PATCH/DELETE) para respetar rate-limits e idempotencia.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config
    const status = error?.response?.status
    const isGet = (config?.method || '').toLowerCase() === 'get'

    if (config && isGet && status === 503) {
      const retryCount = config.__retry503Count || 0
      if (retryCount < 2) {
        config.__retry503Count = retryCount + 1
        const retryAfterHeader = Number(error?.response?.headers?.['retry-after'])
        const baseDelay =
          Number.isFinite(retryAfterHeader) && retryAfterHeader > 0
            ? Math.min(retryAfterHeader * 1000, 5000)
            : retryCount === 0
              ? 900
              : 2200
        const jitter = Math.floor(Math.random() * 250)
        await new Promise((resolve) => setTimeout(resolve, baseDelay + jitter))
        return api(config)
      }
    }

    return Promise.reject(error)
  }
)

// Helper para extraer mensajes de error estándar del backend (Sección 1.3)
export const extractApiErrorMessage = (error, fallback = 'Ocurrió un error inesperado.') => {
  const status = error?.response?.status
  const detail = error?.response?.data?.detail

  if (status === 429) {
    const retryAfter = error?.response?.headers?.['retry-after']
    return retryAfter
      ? `Demasiadas solicitudes. Intenta nuevamente en ${retryAfter} segundos.`
      : 'Demasiadas solicitudes. Espera unos segundos antes de reintentar.'
  }

  if (status === 503) {
    return 'El servicio está temporalmente ocupado. Intenta nuevamente en unos segundos.'
  }

  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail.map((item) => item?.msg || JSON.stringify(item)).join(', ')
  }
  return error?.message || fallback
}

// ==========================================
// 2. DISCOVERY & FEED INTELIGENTE (/discovery)
// ==========================================

// 2.1 Feed Dinámico con Paginación SEEK Bidireccional (GET /discovery/feed)
export const getDiscoveryFeed = async (params = {}) => {
  try {
    const response = await api.get('/discovery/feed', { params })
    return response.data
  } catch (error) {
    console.warn('Error al obtener el discovery feed:', error?.response?.data || error.message)
    throw error
  }
}

// 2.2 Registrar evento de telemetría explícito (solo event_type: "view_detail")
export const recordDiscoveryEvent = async (propertyId) => {
  try {
    const response = await api.post('/discovery/events', {
      property_id: propertyId,
      event_type: 'view_detail',
    })
    return response.data
  } catch (error) {
    console.warn('No se pudo registrar evento de telemetría:', error?.response?.data || error.message)
    return null
  }
}

// ==========================================
// 3. PROPIEDADES, FAVORITOS Y RESEÑAS (/properties)
// ==========================================

// 3.1 Buscador Público con Filtros Multicriterio (GET /properties/)
export const getProperties = async (params = {}) => {
  try {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      if (Array.isArray(value)) {
        // FastAPI espera claves repetidas sin corchetes: amenities=wifi&amenities=power_generator
        value.forEach((item) => {
          if (item !== undefined && item !== null && item !== '') {
            searchParams.append(key, String(item))
          }
        })
      } else {
        searchParams.append(key, String(value))
      }
    })

    const queryString = searchParams.toString()
    const url = queryString ? `/properties/?${queryString}` : '/properties/'
    const response = await api.get(url)
    return response.data
  } catch (error) {
    console.error('Error fetching properties:', error)
    throw error
  }
}

// Búsqueda libre por texto (alias conveniente sobre GET /properties/?search=...)
export const searchProperties = async (searchQuery = '', extraParams = {}) => {
  const params = { ...extraParams }
  if (searchQuery.trim() !== '') {
    params.search = searchQuery.trim()
  }
  return getProperties(params)
}

// 3.2 Detalle Enriquecido de una Posada (GET /properties/{id})
// Nota: con JWT calcula is_favorite y suma +1.0 pt view_detail automáticamente.
export const getPropertyById = async (id) => {
  try {
    const response = await api.get(`/properties/${id}`)
    return response.data
  } catch (error) {
    console.error(`Error fetching property ${id}:`, error)
    throw error
  }
}

// 3.3 Crear una nueva propiedad (POST /properties/) [owner/admin, nace en pending]
export const createProperty = async (propertyData) => {
  try {
    const response = await api.post('/properties/', propertyData)
    return response.data
  } catch (error) {
    console.error('Error al crear propiedad:', error?.response?.data || error.message)
    throw error
  }
}

// 3.4 Listar propiedades del anfitrión autenticado (GET /properties/me)
// Incluye total_clicks embebido en cada propiedad.
export const getMyProperties = async () => {
  try {
    const response = await api.get('/properties/me')
    return Array.isArray(response.data) ? response.data : []
  } catch (error) {
    console.warn('Error al obtener propiedades del anfitrión (/properties/me):', error?.message)
    return []
  }
}

// 3.5 Editar parcialmente o cambiar estado de una propiedad (PATCH /properties/{property_id})
export const updateProperty = async (propertyId, payload) => {
  try {
    const response = await api.patch(`/properties/${propertyId}`, payload)
    return response.data
  } catch (error) {
    console.error(`Error al actualizar propiedad ${propertyId}:`, error?.response?.data || error.message)
    throw error
  }
}

// 3.6 Eliminar una propiedad (DELETE /properties/{property_id})
export const deleteProperty = async (propertyId) => {
  try {
    const response = await api.delete(`/properties/${propertyId}`)
    return response.data
  } catch (error) {
    console.error(`Error al eliminar propiedad ${propertyId}:`, error?.response?.data || error.message)
    throw error
  }
}

// 3.8 Favoritos del Turista
export const getMyFavorites = async () => {
  try {
    const response = await api.get('/properties/favorites/me')
    return Array.isArray(response.data) ? response.data : []
  } catch (error) {
    console.warn('No se pudieron obtener favoritos (/properties/favorites/me):', error?.message)
    return []
  }
}

export const toggleFavorite = async (propertyId, isCurrentlyFavorite) => {
  try {
    if (isCurrentlyFavorite) {
      const response = await api.delete(`/properties/${propertyId}/favorite`)
      return response.data
    } else {
      const response = await api.post(`/properties/${propertyId}/favorite`)
      return response.data
    }
  } catch (error) {
    console.warn(
      `No se pudo actualizar favorito para la propiedad ${propertyId}:`,
      error?.response?.data || error.message
    )
    throw error
  }
}

// 3.9 Reseñas y Calificaciones
export const getPropertyReviews = async (propertyId, page = 1, limit = 5) => {
  try {
    const response = await api.get(`/properties/${propertyId}/reviews`, {
      params: { page, limit },
      timeout: 8000,
    })
    return Array.isArray(response.data) ? response.data : []
  } catch (error) {
    console.warn(`No se pudieron obtener reseñas para ${propertyId}:`, error?.message || error)
    return []
  }
}

export const createPropertyReview = async (propertyId, reviewData) => {
  try {
    const response = await api.post(`/properties/${propertyId}/reviews`, reviewData)
    return response.data
  } catch (error) {
    console.error('Error al crear reseña:', error?.response?.data || error.message)
    throw error
  }
}

// ==========================================
// 4. CATÁLOGOS OFICIALES (/catalogs)
// ==========================================

export const getCatalogs = async () => {
  try {
    const response = await api.get('/catalogs/')
    return response.data
  } catch (error) {
    console.warn('No se pudo cargar /catalogs/:', error?.message)
    return null
  }
}

// ==========================================
// 5. PERFILES Y ONBOARDING B2B (/profiles)
// ==========================================

// 5.1 Obtener mi perfil privado (GET /profiles/me)
export const getMyProfile = async () => {
  try {
    const response = await api.get('/profiles/me')
    return response.data
  } catch (error) {
    console.error('Error al obtener /profiles/me:', error?.response?.data || error.message)
    throw error
  }
}

// 5.2 Actualizar mi perfil personal (PUT /profiles/me)
// Campos oficiales: full_name, username, phone, profile_image_url
export const updateMyProfile = async (profileData) => {
  try {
    const response = await api.put('/profiles/me', profileData, { timeout: 30000 })
    return response.data
  } catch (error) {
    console.error('Error al actualizar perfil:', error?.response?.data || error.message)
    throw error
  }
}

// 5.3 Obtener perfil público (GET /profiles/{id})
export const getProfileById = async (userId) => {
  try {
    const response = await api.get(`/profiles/${userId}`)
    return response.data
  } catch (error) {
    console.warn(`Error al obtener perfil ${userId}:`, error?.message)
    throw error
  }
}

// 5.4 Métricas de reputación del anfitrión (GET /profiles/{owner_id}/host-metrics)
export const getHostMetrics = async (ownerId) => {
  try {
    const response = await api.get(`/profiles/${ownerId}/host-metrics`, { timeout: 8000 })
    return response.data
  } catch (error) {
    console.warn(`Error al obtener métricas del anfitrión ${ownerId}:`, error?.message)
    return null
  }
}

// 5.5 Completar registro fiscal B2B (POST /profiles/me/completar-business)
export const completeBusinessRegistration = async (businessData) => {
  try {
    const response = await api.post('/profiles/me/completar-business', businessData)
    return response.data
  } catch (error) {
    console.error('Error al completar registro B2B:', error?.response?.data || error.message)
    throw error
  }
}

// Alias retrocompatible
export const completeOwnerRegistration = completeBusinessRegistration

// 5.6 URL firmada temporal (60s) del comprobante fiscal privado (GET /profiles/me/document-url)
// REGLA DE SEGURIDAD: No cachear, persistir ni loguear el enlace retornado.
export const getMyDocumentSignedUrl = async () => {
  const response = await api.get('/profiles/me/document-url')
  return response.data
}

// ==========================================
// 6. INVITACIONES PRIVADAS B2B (/invitations)
// ==========================================

// 6.2 Validar token de invitación (GET /invitations/validate?token=...)
export const validateInvitationToken = async (token) => {
  try {
    const response = await api.get('/invitations/validate', {
      params: { token },
    })
    return response.data
  } catch (error) {
    console.error('Error al validar token de invitación:', error?.response?.data || error.message)
    throw error
  }
}

// ==========================================
// 7. COTIZACIONES FINANCIERAS (/bookings)
// ==========================================

// 7.1 Cotizar estadía (POST /bookings/quote) — suma +5.0 pts quote_stay automáticamente
export const quoteBooking = async (quoteData) => {
  try {
    const response = await api.post('/bookings/quote', quoteData)
    return response.data
  } catch (error) {
    console.warn('Error al cotizar estadía:', error?.response?.data || error.message)
    throw error
  }
}

// ==========================================
// 8. CONVERSACIONES Y MÉTRICAS (/conversations, /metrics)
// ==========================================

// 8.1 Iniciar contacto directo con anfitrión + deep-link WhatsApp (POST /conversations/start)
export const startConversation = async ({ property_id, host_id, initial_message }) => {
  try {
    const response = await api.post('/conversations/start', {
      property_id,
      host_id,
      initial_message,
    })
    return response.data
  } catch (error) {
    console.warn('Error al iniciar conversación:', error?.response?.data || error.message)
    throw error
  }
}

// 8.2 Registrar clic directo al botón de WhatsApp (POST /metrics/lead-click)
export const trackLeadClick = async (propertyId) => {
  try {
    const response = await api.post('/metrics/lead-click', {
      property_id: propertyId,
    })
    return response.data
  } catch (error) {
    console.warn('No se pudo registrar el clic de WhatsApp:', error)
    return null
  }
}

// 8.3 Resumen de clics individual y por lote (Anti-N+1)
export const getLeadSummary = async (propertyId) => {
  try {
    const response = await api.get(`/metrics/propiedad/${propertyId}/resumen`, {
      timeout: 8000,
    })
    return response.data?.total_clicks ?? 0
  } catch (error) {
    console.warn(`No se pudo obtener resumen de leads para ${propertyId}:`, error?.message)
    return 0
  }
}

export const getLeadSummaryBatch = async (propertyIds = []) => {
  if (!Array.isArray(propertyIds) || propertyIds.length === 0) return {}
  try {
    const response = await api.get('/metrics/resumen-lote', {
      params: { ids: propertyIds.join(',') },
      timeout: 8000,
    })
    return response.data?.counts || {}
  } catch (error) {
    console.warn('Error en resumen de leads por lote:', error?.message)
    return {}
  }
}

export default api
