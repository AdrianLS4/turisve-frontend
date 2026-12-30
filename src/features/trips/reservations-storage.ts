export interface ReservationRecord {
  id: string
  property_id: string
  property_title: string
  property_image: string
  host_name: string
  location_label: string
  check_in: string
  check_out: string
  nights: number
  guests: number
  total_amount: number
  currency: string
  created_at: string
  whatsapp_url?: string
}

const STORAGE_KEY = "turisve_local_reservations_v1"

/**
 * Obtiene las solicitudes de reserva guardadas localmente por el turista.
 * (El backend oficial de TurisVE Fase 2 registra leads en POST /conversations/start
 * y aún no expone un endpoint GET /reservations, por lo que persistimos el itinerario
 * localmente para que "Mis Reservas" funcione de inmediato sin errores 404).
 */
export function getLocalReservations(): ReservationRecord[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveLocalReservation(record: ReservationRecord): void {
  if (typeof window === "undefined") return
  try {
    const existing = getLocalReservations()
    const next = [record, ...existing.filter((item) => item.id !== record.id)]
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignorar errores de cuota o modo privado
  }
}
