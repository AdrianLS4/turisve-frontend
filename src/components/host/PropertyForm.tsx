'use client'

import React from 'react'
import {
  MapPin,
  DollarSign,
  Users,
  Bed,
  Bath,
  Phone,
  Image as ImageIcon,
  Plus,
  Trash2,
  Loader2,
  Eye,
  Wifi,
  Wind,
  Utensils,
  Car,
  Flame,
  Zap,
  Droplet,
  Waves,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'

const VENEZUELA_STATES = [
  'Amazonas',
  'Anzoátegui',
  'Apure',
  'Aragua',
  'Barinas',
  'Bolívar',
  'Carabobo',
  'Cojedes',
  'Delta Amacuro',
  'Distrito Capital',
  'Falcón',
  'Guárico',
  'La Guaira',
  'Lara',
  'Mérida',
  'Miranda',
  'Monagas',
  'Nueva Esparta',
  'Portuguesa',
  'Sucre',
  'Táchira',
  'Trujillo',
  'Yaracuy',
  'Zulia',
]

const CATEGORIES = [
  { value: 'posada', label: 'Posada' },
  { value: 'hotel', label: 'Hotel' },
  { value: 'cabana', label: 'Cabaña' },
  { value: 'apartamento', label: 'Apartamento' },
  { value: 'casa_playa', label: 'Casa de Playa' },
  { value: 'glamping', label: 'Glamping' },
]

export interface PropertyCapacitiesState {
  max_guests: number
  bedrooms_count: number
  beds_count: number
  baths_count: number
}

export interface PropertyAmenitiesState {
  wifi: boolean
  air_conditioning: boolean
  kitchen: boolean
  parking: boolean
  hot_water: boolean
  power_generator: boolean
  water_tank: boolean
  swimming_pool: boolean
}

export interface PropertyPoliciesState {
  min_nights: number
  no_parties: boolean
  no_smoking: boolean
  pet_friendly: boolean
}

export interface SelectedFileItem {
  file: File
  previewUrl: string
}

interface PropertyFormProps {
  isEditing: boolean
  editingPropertyId: string | number | null
  isOwner: boolean
  submitting: boolean
  uploadingImages: boolean
  name: string
  category: string
  description: string
  whatsappNumber: string
  stateName: string
  municipality: string
  formattedAddress: string
  latitude: string
  longitude: string
  pricePerNight: string
  currency: string
  capacities: PropertyCapacitiesState
  amenities: PropertyAmenitiesState
  policies: PropertyPoliciesState
  selectedFiles: SelectedFileItem[]
  manualImageUrls: string[]
  imageUrlInput: string
  previewPayload: any | null
  onNameChange: (val: string) => void
  onCategoryChange: (val: string) => void
  onDescriptionChange: (val: string) => void
  onWhatsappNumberChange: (val: string) => void
  onStateNameChange: (val: string) => void
  onMunicipalityChange: (val: string) => void
  onFormattedAddressChange: (val: string) => void
  onLatitudeChange: (val: string) => void
  onLongitudeChange: (val: string) => void
  onPricePerNightChange: (val: string) => void
  onCurrencyChange: (val: string) => void
  onCapacitiesChange: (next: PropertyCapacitiesState) => void
  onToggleAmenity: (key: keyof PropertyAmenitiesState) => void
  onPoliciesChange: (next: PropertyPoliciesState) => void
  onFilesSelected: (e: React.ChangeEvent<HTMLInputElement>) => void
  onRemoveSelectedFile: (index: number) => void
  onImageUrlInputChange: (val: string) => void
  onAddImageUrl: () => void
  onRemoveManualUrl: (index: number) => void
  onCancelEdit: () => void
  onFillDemoData: () => void
  onSubmit: (e: React.FormEvent) => void
}

const AMENITY_ITEMS: {
  key: keyof PropertyAmenitiesState
  label: string
  icon: React.ComponentType<{ className?: string }>
}[] = [
  { key: 'wifi', label: 'Wi-Fi', icon: Wifi },
  { key: 'air_conditioning', label: 'Aire acondicionado', icon: Wind },
  { key: 'kitchen', label: 'Cocina equipada', icon: Utensils },
  { key: 'parking', label: 'Estacionamiento', icon: Car },
  { key: 'hot_water', label: 'Agua caliente', icon: Flame },
  { key: 'power_generator', label: 'Planta eléctrica', icon: Zap },
  { key: 'water_tank', label: 'Tanque de agua', icon: Droplet },
  { key: 'swimming_pool', label: 'Piscina', icon: Waves },
]

export default function PropertyForm({
  isEditing,
  editingPropertyId,
  isOwner,
  submitting,
  uploadingImages,
  name,
  category,
  description,
  whatsappNumber,
  stateName,
  municipality,
  formattedAddress,
  latitude,
  longitude,
  pricePerNight,
  currency,
  capacities,
  amenities,
  policies,
  selectedFiles,
  manualImageUrls,
  imageUrlInput,
  previewPayload,
  onNameChange,
  onCategoryChange,
  onDescriptionChange,
  onWhatsappNumberChange,
  onStateNameChange,
  onMunicipalityChange,
  onFormattedAddressChange,
  onLatitudeChange,
  onLongitudeChange,
  onPricePerNightChange,
  onCurrencyChange,
  onCapacitiesChange,
  onToggleAmenity,
  onPoliciesChange,
  onFilesSelected,
  onRemoveSelectedFile,
  onImageUrlInputChange,
  onAddImageUrl,
  onRemoveManualUrl,
  onCancelEdit,
  onFillDemoData,
  onSubmit,
}: PropertyFormProps) {
  const totalPhotosCount = selectedFiles.length + manualImageUrls.length

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {/* Encabezado de modo crear / editar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
        <div>
          <h2 className="text-sm font-bold text-white">
            {isEditing
              ? `Editando Alojamiento #${editingPropertyId}`
              : 'Registrar Nuevo Alojamiento'}
          </h2>
          <p className="text-xs text-neutral-400">
            {isEditing
              ? 'Actualiza los datos, comodidades o fotografías del alojamiento y guarda los cambios.'
              : 'Nace en estado de revisión (pending) · Sube de 1 a 10 fotos al bucket properties (5+ fotos suman +10 pts).'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isEditing && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cancelar edición
            </button>
          )}
          <button
            type="button"
            onClick={onFillDemoData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-rose-400" />
            Llenar datos de prueba
          </button>
        </div>
      </div>

      {/* 1. Información General */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="text-sm font-bold text-white border-b border-neutral-800 pb-3">
          1. Información General y Contacto
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Nombre de la propiedad *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="Ej. Posada TurisVE Morrocoy"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Categoría *
            </label>
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-neutral-300 mb-1.5">
            Descripción *
          </label>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="Describe la propiedad, servicios y ubicación..."
            className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500"
          />
        </div>

        <div className="max-w-md">
          <label className="block text-xs font-medium text-neutral-300 mb-1.5">
            WhatsApp oficial *
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="tel"
              required
              value={whatsappNumber}
              onChange={(e) => onWhatsappNumberChange(e.target.value)}
              placeholder="+584121234567"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500"
            />
          </div>
        </div>
      </div>

      {/* 2. Ubicación Geográfica */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="text-sm font-bold text-white border-b border-neutral-800 pb-3 flex items-center gap-2">
          <MapPin className="w-4 h-4 text-rose-500" />
          2. Ubicación Geográfica (Obligatoria)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Estado *
            </label>
            <select
              value={stateName}
              onChange={(e) => onStateNameChange(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500"
            >
              {VENEZUELA_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Municipio *
            </label>
            <input
              type="text"
              required
              value={municipality}
              onChange={(e) => onMunicipalityChange(e.target.value)}
              placeholder="Ej. Silva"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-neutral-300 mb-1.5">
            Dirección completa *
          </label>
          <input
            type="text"
            required
            value={formattedAddress}
            onChange={(e) => onFormattedAddressChange(e.target.value)}
            placeholder="Ej. Avenida Libertador, Sector El Faro, Tucacas, Falcón"
            className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Latitud *
            </label>
            <input
              type="text"
              required
              value={latitude}
              onChange={(e) => onLatitudeChange(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2 text-sm text-white font-mono focus:outline-none focus:border-rose-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Longitud *
            </label>
            <input
              type="text"
              required
              value={longitude}
              onChange={(e) => onLongitudeChange(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2 text-sm text-white font-mono focus:outline-none focus:border-rose-500"
            />
          </div>
        </div>
      </div>

      {/* 3. Tarifa y Capacidades */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="text-sm font-bold text-white border-b border-neutral-800 pb-3 flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-emerald-400" />
          3. Tarifa y Capacidades
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Precio por noche *
            </label>
            <input
              type="number"
              min={1}
              step="0.01"
              required
              value={pricePerNight}
              onChange={(e) => onPricePerNightChange(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Moneda
            </label>
            <select
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500"
            >
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Mínimo de noches
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={policies.min_nights}
              onChange={(e) =>
                onPoliciesChange({
                  ...policies,
                  min_nights: Math.max(1, Number(e.target.value)),
                })
              }
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800">
            <label className="flex items-center gap-1.5 text-[11px] text-neutral-400 mb-1">
              <Users className="w-3.5 h-3.5 text-rose-400" />
              Máx. huéspedes
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={capacities.max_guests}
              onChange={(e) =>
                onCapacitiesChange({
                  ...capacities,
                  max_guests: Math.max(1, Number(e.target.value)),
                })
              }
              className="w-full bg-transparent text-sm font-bold text-white outline-none"
            />
          </div>

          <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800">
            <label className="flex items-center gap-1.5 text-[11px] text-neutral-400 mb-1">
              <Bed className="w-3.5 h-3.5 text-rose-400" />
              Habitaciones
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={capacities.bedrooms_count}
              onChange={(e) =>
                onCapacitiesChange({
                  ...capacities,
                  bedrooms_count: Math.max(1, Number(e.target.value)),
                })
              }
              className="w-full bg-transparent text-sm font-bold text-white outline-none"
            />
          </div>

          <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800">
            <label className="flex items-center gap-1.5 text-[11px] text-neutral-400 mb-1">
              <Bed className="w-3.5 h-3.5 text-rose-400" />
              Camas
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={capacities.beds_count}
              onChange={(e) =>
                onCapacitiesChange({
                  ...capacities,
                  beds_count: Math.max(1, Number(e.target.value)),
                })
              }
              className="w-full bg-transparent text-sm font-bold text-white outline-none"
            />
          </div>

          <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800">
            <label className="flex items-center gap-1.5 text-[11px] text-neutral-400 mb-1">
              <Bath className="w-3.5 h-3.5 text-rose-400" />
              Baños
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={capacities.baths_count}
              onChange={(e) =>
                onCapacitiesChange({
                  ...capacities,
                  baths_count: Math.max(1, Number(e.target.value)),
                })
              }
              className="w-full bg-transparent text-sm font-bold text-white outline-none"
            />
          </div>
        </div>
      </div>

      {/* 4. Comodidades y Políticas */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <h3 className="text-sm font-bold text-white border-b border-neutral-800 pb-3">
          4. Comodidades y Políticas
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          {AMENITY_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = amenities[key]
            return (
              <button
                key={key}
                type="button"
                onClick={() => onToggleAmenity(key)}
                className={`p-3 rounded-xl border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-rose-500/15 border-rose-500/50 text-white'
                    : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="font-medium truncate">{label}</span>
              </button>
            )
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
          <label className="flex items-center justify-between p-3 rounded-xl bg-neutral-950 border border-neutral-800 cursor-pointer">
            <span className="text-neutral-300">Prohibido fiestas</span>
            <input
              type="checkbox"
              checked={policies.no_parties}
              onChange={(e) => onPoliciesChange({ ...policies, no_parties: e.target.checked })}
              className="accent-rose-600"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-xl bg-neutral-950 border border-neutral-800 cursor-pointer">
            <span className="text-neutral-300">No fumar</span>
            <input
              type="checkbox"
              checked={policies.no_smoking}
              onChange={(e) => onPoliciesChange({ ...policies, no_smoking: e.target.checked })}
              className="accent-rose-600"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-xl bg-neutral-950 border border-neutral-800 cursor-pointer">
            <span className="text-neutral-300">Acepta mascotas</span>
            <input
              type="checkbox"
              checked={policies.pet_friendly}
              onChange={(e) => onPoliciesChange({ ...policies, pet_friendly: e.target.checked })}
              className="accent-rose-600"
            />
          </label>
        </div>
      </div>

      {/* 5. Fotografías del Alojamiento */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-rose-500" />
              5. Fotografías del Alojamiento (1 a 10 fotos · Bucket: properties)
            </h3>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              {totalPhotosCount >= 5
                ? 'Excelente: tienes 5 o más fotos (+10.0 pts de calidad multimedia en Discovery).'
                : `Seleccionadas: ${totalPhotosCount}/10 · Tip: sube al menos 5 fotos para sumar +10.0 pts en Discovery.`}
            </p>
          </div>
        </div>

        <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border border-dashed border-neutral-700 hover:border-rose-500/70 bg-neutral-950/70 hover:bg-neutral-950 transition-colors cursor-pointer text-center">
          <Upload className="w-5 h-5 text-rose-400" />
          <div className="text-xs font-medium text-neutral-200">
            Selecciona entre 1 y 10 fotografías (JPG, PNG o WEBP)
          </div>
          <div className="text-[11px] text-neutral-500">
            Se comprimen y suben directamente a Supabase Storage (bucket{' '}
            <code>properties</code>) antes de enviar a FastAPI
          </div>
          <input
            id="fotos_posada"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={onFilesSelected}
            className="hidden"
          />
        </label>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="url"
            value={imageUrlInput}
            onChange={(e) => onImageUrlInputChange(e.target.value)}
            placeholder="Opcional: agregar URL https://... directamente a la galería"
            className="flex-1 bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500"
          />
          <button
            type="button"
            onClick={onAddImageUrl}
            className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Agregar URL
          </button>
        </div>

        {(selectedFiles.length > 0 || manualImageUrls.length > 0) && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
            {selectedFiles.map((item, idx) => (
              <div
                key={`file_${idx}`}
                className="relative group rounded-xl overflow-hidden border border-neutral-800 h-28 bg-neutral-950"
              >
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-[10px] text-emerald-300">
                  Archivo #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveSelectedFile(idx)}
                  className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/75 text-white hover:bg-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {manualImageUrls.map((url, idx) => (
              <div
                key={`url_${idx}`}
                className="relative group rounded-xl overflow-hidden border border-neutral-800 h-28 bg-neutral-950"
              >
                <img src={url} alt="" className="w-full h-full object-cover" />
                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-[10px] text-sky-300">
                  URL #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveManualUrl(idx)}
                  className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/75 text-white hover:bg-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>
              {uploadingImages
                ? 'Comprimiendo y subiendo fotografías a Supabase Storage...'
                : isEditing
                ? 'Guardando cambios en FastAPI...'
                : 'Registrando propiedad en FastAPI...'}
            </span>
          </>
        ) : isOwner ? (
          <span>
            {isEditing
              ? 'Guardar Cambios del Alojamiento'
              : 'Subir Fotos y Publicar Alojamiento'}
          </span>
        ) : (
          <span>
            {isEditing ? 'Previsualizar Cambios' : 'Probar y Previsualizar Alojamiento'}
          </span>
        )}
      </button>

      {previewPayload && (
        <details className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 text-xs text-neutral-300">
          <summary className="cursor-pointer font-semibold text-neutral-200 flex items-center gap-1.5">
            <Eye className="w-4 h-4 text-rose-400" />
            Ver JSON generado para la API
          </summary>
          <pre className="mt-3 p-3 rounded-xl bg-neutral-950 overflow-x-auto text-[11px] text-emerald-300">
            {JSON.stringify(previewPayload, null, 2)}
          </pre>
        </details>
      )}
    </form>
  )
}