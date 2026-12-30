"use client"

import { useState, useEffect } from "react"
import {
  X,
  SlidersHorizontal,
  Zap,
  Droplet,
  Wifi,
  Waves,
  Car,
  Utensils,
  Flame,
  ShieldAlert,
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

export const DEFAULT_FILTERS: FilterOptions = {
  state: "",
  minPrice: 0,
  maxPrice: 500,
  guests: 1,
  minBedrooms: 0,
  amenities: [],
  policies: [],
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
  "Anzoátegui",
  "Aragua",
  "Bolívar",
  "Carabobo",
  "Dependencias Federales",
  "Falcón",
  "La Guaira",
  "Mérida",
  "Miranda",
  "Nueva Esparta",
  "Sucre",
  "Táchira",
]

const AMENITIES_LIST = [
  { id: "power_generator", label: "Planta Eléctrica", icon: Zap },
  { id: "water_tank", label: "Agua Continua", icon: Droplet },
  { id: "wifi", label: "Starlink / Wi-Fi", icon: Wifi },
  { id: "swimming_pool", label: "Piscina", icon: Waves },
  { id: "parking", label: "Estacionamiento", icon: Car },
  { id: "kitchen", label: "Cocina", icon: Utensils },
  { id: "hot_water", label: "Agua Caliente", icon: Flame },
]

const POLICIES_LIST = [
  { id: "no_smoking", label: "No Fumar" },
  { id: "no_pets", label: "Sin Mascotas" },
  { id: "pet_friendly", label: "Pet Friendly" },
  { id: "no_parties", label: "Sin Fiestas" },
]

export function AdvancedFiltersModal({
  isOpen,
  onClose,
  filters,
  onApplyFilters,
  onResetFilters,
}: AdvancedFiltersModalProps) {
  const [localState, setLocalState] = useState<string>(filters.state || "Todos")
  const [minPrice, setMinPrice] = useState<number>(filters.minPrice || 0)
  const [maxPrice, setMaxPrice] = useState<number>(filters.maxPrice || 500)
  const [guests, setGuests] = useState<number>(filters.guests || 1)
  const [minBedrooms, setMinBedrooms] = useState<number>(filters.minBedrooms || 0)
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(filters.amenities || [])
  const [selectedPolicies, setSelectedPolicies] = useState<string[]>(filters.policies || [])

  // Sincronizar estado local cada vez que se abre el modal o cambian los filtros externos
  useEffect(() => {
    if (isOpen) {
      setLocalState(filters.state || "Todos")
      setMinPrice(filters.minPrice || 0)
      setMaxPrice(filters.maxPrice || 500)
      setGuests(filters.guests || 1)
      setMinBedrooms(filters.minBedrooms || 0)
      setSelectedAmenities(filters.amenities || [])
      setSelectedPolicies(filters.policies || [])
    }
  }, [filters, isOpen])

  if (!isOpen) return null

  const toggleItem = (list: string[], setList: (v: string[]) => void, id: string) => {
    if (list.includes(id)) {
      setList(list.filter((item) => item !== id))
    } else {
      setList([...list, id])
    }
  }

  const handleApply = () => {
    onApplyFilters({
      state: localState === "Todos" ? "" : localState,
      minPrice,
      maxPrice,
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
    setMinBedrooms(0)
    setSelectedAmenities([])
    setSelectedPolicies([])
    onResetFilters()
    onClose()
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs md:p-4 animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full md:max-w-lg rounded-t-3xl md:rounded-3xl bg-white shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-300"
      >
        {/* Drag Handle (Móvil) */}
        <div className="md:hidden pt-3 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#E5E5E5]" />
        </div>

        {/* Cabecera Modal */}
        <div className="flex items-center justify-between border-b border-[#E5E5E5] px-6 py-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#E11D48]" />
            <h2 className="font-headline text-[17px] font-extrabold text-[#171717]">
              Filtros de Infraestructura
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar filtros"
            className="w-8 h-8 rounded-full bg-[#F5F5F5] text-[#171717] hover:bg-[#E5E5E5] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cuerpo Scrolleable */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* 1. Estado / Región */}
          <div className="space-y-2">
            <label className="block font-mono text-[11px] font-bold uppercase tracking-[0.5px] text-[#6F6F6F]">
              Estado / Región
            </label>
            <select
              value={localState}
              onChange={(e) => setLocalState(e.target.value)}
              className="w-full bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl px-4 py-2.5 text-sm font-medium text-[#171717] outline-none focus:border-[#F43F5E] transition-colors"
            >
              {VENEZUELA_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Rango de Precios (min_price / max_price) */}
          <div className="space-y-3">
            <label className="block font-mono text-[11px] font-bold uppercase tracking-[0.5px] text-[#6F6F6F]">
              Precio por Noche (USD)
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl px-3 py-2">
                <span className="block font-mono text-[10px] font-bold text-[#737373] uppercase">
                  Mínimo
                </span>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-sm font-bold text-[#171717]">$</span>
                  <input
                    type="number"
                    min={0}
                    max={maxPrice}
                    value={minPrice}
                    onChange={(e) => setMinPrice(Math.max(0, Number(e.target.value)))}
                    className="w-full bg-transparent text-sm font-bold text-[#171717] focus:outline-none tabular-nums"
                  />
                </div>
              </div>

              <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl px-3 py-2">
                <span className="block font-mono text-[10px] font-bold text-[#737373] uppercase">
                  Máximo
                </span>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-sm font-bold text-[#171717]">$</span>
                  <input
                    type="number"
                    min={minPrice}
                    max={2000}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Math.max(minPrice, Number(e.target.value)))}
                    className="w-full bg-transparent text-sm font-bold text-[#171717] focus:outline-none tabular-nums"
                  />
                </div>
              </div>
            </div>

            <input
              type="range"
              min={0}
              max={500}
              step={10}
              value={Math.min(500, maxPrice)}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#E11D48] cursor-pointer"
            />
          </div>

          {/* 3. Capacidades: Huéspedes (min_guests) y Habitaciones (min_bedrooms) */}
          <div className="divide-y divide-[#F5F5F5] border-y border-[#F5F5F5]">
            <div className="flex items-center justify-between py-3">
              <div>
                <span className="block text-sm font-bold text-[#171717]">Huéspedes</span>
                <span className="text-xs text-[#6F6F6F]">Capacidad mínima requerida</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setGuests(Math.max(1, guests - 1))}
                  className="w-8 h-8 rounded-full border border-[#E5E5E5] flex items-center justify-center font-bold text-[#171717] hover:border-[#F43F5E] active:scale-95 transition-all cursor-pointer"
                >
                  -
                </button>
                <span className="w-6 text-center text-sm font-bold text-[#171717] tabular-nums">
                  {guests}
                </span>
                <button
                  type="button"
                  onClick={() => setGuests(guests + 1)}
                  className="w-8 h-8 rounded-full border border-[#E5E5E5] flex items-center justify-center font-bold text-[#171717] hover:border-[#F43F5E] active:scale-95 transition-all cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <span className="block text-sm font-bold text-[#171717]">Habitaciones</span>
                <span className="text-xs text-[#6F6F6F]">Mínimo de cuartos (0 = cualquiera)</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMinBedrooms(Math.max(0, minBedrooms - 1))}
                  className="w-8 h-8 rounded-full border border-[#E5E5E5] flex items-center justify-center font-bold text-[#171717] hover:border-[#F43F5E] active:scale-95 transition-all cursor-pointer"
                >
                  -
                </button>
                <span className="w-6 text-center text-sm font-bold text-[#171717] tabular-nums">
                  {minBedrooms === 0 ? "Any" : minBedrooms}
                </span>
                <button
                  type="button"
                  onClick={() => setMinBedrooms(minBedrooms + 1)}
                  className="w-8 h-8 rounded-full border border-[#E5E5E5] flex items-center justify-center font-bold text-[#171717] hover:border-[#F43F5E] active:scale-95 transition-all cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* 4. Servicios / Comodidades (amenities) */}
          <div className="space-y-3">
            <label className="block font-mono text-[11px] font-bold uppercase tracking-[0.5px] text-[#6F6F6F]">
              Servicios & Infraestructura
            </label>
            <div className="flex flex-wrap gap-2">
              {AMENITIES_LIST.map((item) => {
                const Icon = item.icon
                const isSelected = selectedAmenities.includes(item.id)

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(selectedAmenities, setSelectedAmenities, item.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#E11D48] bg-[#E11D48] text-white shadow-xs"
                        : "border-[#E5E5E5] bg-white text-[#171717] hover:border-[#F43F5E]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 5. Políticas (policies) */}
          <div className="space-y-3">
            <label className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.5px] text-[#6F6F6F]">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Políticas</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {POLICIES_LIST.map((pol) => {
                const isSelected = selectedPolicies.includes(pol.id)
                return (
                  <button
                    key={pol.id}
                    type="button"
                    onClick={() => toggleItem(selectedPolicies, setSelectedPolicies, pol.id)}
                    className={`px-3.5 py-2 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#E11D48] bg-[#FFF1F2] text-[#BE123C]"
                        : "border-[#E5E5E5] bg-white text-[#171717] hover:border-[#F43F5E]"
                    }`}
                  >
                    {pol.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Footer Fijo de Acciones */}
        <div className="border-t border-[#E5E5E5] px-6 py-4 bg-white flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-xs font-bold text-[#171717] transition-colors cursor-pointer"
          >
            Limpiar
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="flex-1 py-3 bg-gradient-to-r from-[#E11D48] to-[#EC4899] hover:opacity-95 text-white text-xs font-bold rounded-full transition-all shadow-sm active:scale-[0.99] cursor-pointer"
          >
            Aplicar Filtros
          </button>
        </div>
      </div>
    </div>
  )
}
