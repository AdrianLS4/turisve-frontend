"use client"

import { useState, useEffect } from "react"
import {
  X,
  SlidersHorizontal,
  Zap,
  Droplet,
  Wifi,
  Waves,
  Wind,
  Car,
  Utensils,
  PawPrint,
} from "lucide-react"

export interface FilterOptions {
  state: string
  minPrice: number
  maxPrice: number
  guests: number
  minBedrooms: number
  amenities: string[]
  policies: string[]
}

interface AdvancedFiltersModalProps {
  isOpen: boolean
  onClose: () => void
  filters: FilterOptions
  onApplyFilters: (filters: FilterOptions) => void
  onResetFilters: () => void
}

const VENEZUELA_STATES = [
  "Todos",
  "Amazonas",
  "Anzoátegui",
  "Apure",
  "Aragua",
  "Barinas",
  "Bolívar",
  "Carabobo",
  "Cojedes",
  "Delta Amacuro",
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

// Claves exactas del esquema PropiedadResponse (amenities) del backend
const AMENITIES_LIST = [
  { id: "power_generator", label: "Planta Eléctrica", icon: Zap },
  { id: "water_tank", label: "Tanque de Agua", icon: Droplet },
  { id: "wifi", label: "Starlink / Wi-Fi", icon: Wifi },
  { id: "swimming_pool", label: "Piscina", icon: Waves },
  { id: "air_conditioning", label: "Aire Acondicionado", icon: Wind },
  { id: "parking", label: "Estacionamiento", icon: Car },
  { id: "kitchen", label: "Cocina Equipada", icon: Utensils },
]

// Políticas soportadas por GET /properties/?policies=...
const POLICIES_LIST = [
  { id: "pet_friendly", label: "Acepta Mascotas (Pet Friendly)", icon: PawPrint },
]

export function AdvancedFiltersModal({
  isOpen,
  onClose,
  filters,
  onApplyFilters,
  onResetFilters,
}: AdvancedFiltersModalProps) {
  const [localState, setLocalState] = useState<string>(filters.state || "Todos")
  const [minPrice, setMinPrice] = useState<number>(filters.minPrice ?? 0)
  const [maxPrice, setMaxPrice] = useState<number>(filters.maxPrice ?? 500)
  const [guests, setGuests] = useState<number>(filters.guests ?? 1)
  const [minBedrooms, setMinBedrooms] = useState<number>(filters.minBedrooms ?? 1)
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(filters.amenities || [])
  const [selectedPolicies, setSelectedPolicies] = useState<string[]>(filters.policies || [])

  // Sincronizar estado interno cada vez que se abre el modal
  useEffect(() => {
    if (isOpen) {
      setLocalState(filters.state || "Todos")
      setMinPrice(filters.minPrice ?? 0)
      setMaxPrice(filters.maxPrice ?? 500)
      setGuests(filters.guests ?? 1)
      setMinBedrooms(filters.minBedrooms ?? 1)
      setSelectedAmenities(filters.amenities || [])
      setSelectedPolicies(filters.policies || [])
    }
  }, [isOpen, filters])

  if (!isOpen) return null

  const toggleAmenity = (id: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    )
  }

  const togglePolicy = (id: string) => {
    setSelectedPolicies((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    )
  }

  const handleApply = () => {
    const safeMin = Math.max(0, Number(minPrice) || 0)
    const safeMax = Math.max(safeMin, Number(maxPrice) || 500)

    onApplyFilters({
      state: localState === "Todos" ? "" : localState,
      minPrice: safeMin,
      maxPrice: safeMax,
      guests,
      minBedrooms,
      amenities: selectedAmenities,
      policies: selectedPolicies,
    })
    onClose()
  }

  const handleReset = () => {
    setLocalState("Todos")
    setMinPrice(0)
    setMaxPrice(500)
    setGuests(1)
    setMinBedrooms(1)
    setSelectedAmenities([])
    setSelectedPolicies([])
    onResetFilters()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Cabecera Modal */}
        <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-rose-500" />
            <h2 className="text-lg font-bold text-neutral-900">Filtros Avanzados</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-full hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Estado / Región */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-neutral-700">
            Estado / Región
          </label>
          <select
            value={localState}
            onChange={(e) => setLocalState(e.target.value)}
            className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 text-sm font-medium text-neutral-800 outline-none focus:border-rose-400 transition-colors"
          >
            {VENEZUELA_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {/* 2. Rango de Precios */}
        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-neutral-700">
            Rango de Precio por Noche (USD)
          </label>
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-neutral-50 border border-neutral-200 rounded-xl p-2.5">
              <label className="block text-[10px] font-semibold text-neutral-400 uppercase text-center">
                Mínimo (USD)
              </label>
              <input
                type="number"
                min={0}
                max={maxPrice}
                value={minPrice}
                onChange={(e) => setMinPrice(Math.max(0, Number(e.target.value)))}
                className="w-full text-center bg-transparent text-sm font-bold text-neutral-900 outline-none"
              />
            </div>
            <span className="text-neutral-400 font-bold">-</span>
            <div className="flex-1 bg-neutral-50 border border-neutral-200 rounded-xl p-2.5">
              <label className="block text-[10px] font-semibold text-neutral-400 uppercase text-center">
                Máximo (USD)
              </label>
              <input
                type="number"
                min={minPrice}
                max={2000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Math.max(minPrice, Number(e.target.value)))}
                className="w-full text-center bg-transparent text-sm font-bold text-neutral-900 outline-none"
              />
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={500}
            step={10}
            value={Math.min(500, maxPrice)}
            onChange={(e) => {
              const val = Number(e.target.value)
              setMaxPrice(val)
              if (minPrice > val) setMinPrice(val)
            }}
            className="w-full accent-rose-500 cursor-pointer"
          />
        </div>

        {/* 3. Capacidades: Huéspedes y Habitaciones */}
        <div className="space-y-3 py-3 border-y border-neutral-100">
          <div className="flex items-center justify-between">
            <div>
              <span className="block text-sm font-bold text-neutral-900">Huéspedes</span>
              <span className="text-xs text-neutral-500">Capacidad mínima requerida</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setGuests(Math.max(1, guests - 1))}
                className="w-8 h-8 rounded-full border border-neutral-300 flex items-center justify-center font-bold text-neutral-600 hover:bg-neutral-100 active:scale-95 transition-all cursor-pointer"
              >
                -
              </button>
              <span className="w-6 text-center text-sm font-bold text-neutral-900">{guests}</span>
              <button
                type="button"
                onClick={() => setGuests(guests + 1)}
                className="w-8 h-8 rounded-full border border-neutral-300 flex items-center justify-center font-bold text-neutral-600 hover:bg-neutral-100 active:scale-95 transition-all cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div>
              <span className="block text-sm font-bold text-neutral-900">Habitaciones</span>
              <span className="text-xs text-neutral-500">Cantidad mínima de cuartos</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMinBedrooms(Math.max(1, minBedrooms - 1))}
                className="w-8 h-8 rounded-full border border-neutral-300 flex items-center justify-center font-bold text-neutral-600 hover:bg-neutral-100 active:scale-95 transition-all cursor-pointer"
              >
                -
              </button>
              <span className="w-6 text-center text-sm font-bold text-neutral-900">{minBedrooms}</span>
              <button
                type="button"
                onClick={() => setMinBedrooms(minBedrooms + 1)}
                className="w-8 h-8 rounded-full border border-neutral-300 flex items-center justify-center font-bold text-neutral-600 hover:bg-neutral-100 active:scale-95 transition-all cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* 4. Servicios / Amenidades */}
        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-neutral-700">
            Servicios Indispensables
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {AMENITIES_LIST.map((item) => {
              const Icon = item.icon
              const isSelected = selectedAmenities.includes(item.id)

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleAmenity(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all text-left cursor-pointer ${
                    isSelected
                      ? "border-rose-500 bg-rose-50 text-rose-600 shadow-xs"
                      : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isSelected ? "text-rose-500" : "text-neutral-400"}`} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* 5. Políticas */}
        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-neutral-700">
            Normas y Políticas
          </label>
          <div className="grid grid-cols-1 gap-2.5">
            {POLICIES_LIST.map((item) => {
              const Icon = item.icon
              const isSelected = selectedPolicies.includes(item.id)

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => togglePolicy(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all text-left cursor-pointer ${
                    isSelected
                      ? "border-rose-500 bg-rose-50 text-rose-600 shadow-xs"
                      : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isSelected ? "text-rose-500" : "text-neutral-400"}`} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Botones de Acción */}
        <div className="pt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-semibold text-neutral-500 hover:text-neutral-900 underline px-2 py-1 cursor-pointer"
          >
            Limpiar filtros
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="px-6 py-3 bg-black hover:bg-neutral-800 text-white text-xs font-bold rounded-xl transition-all shadow-md active:scale-98 cursor-pointer"
          >
            Mostrar Resultados
          </button>
        </div>
      </div>
    </div>
  )
}