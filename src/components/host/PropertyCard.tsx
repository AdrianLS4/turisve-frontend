'use client'

import React from 'react'
import {
  Building2,
  Clock,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  XCircle,
  Pencil,
  Trash2,
  Loader2,
  Image as ImageIcon,
  MapPin,
  Sparkles,
} from 'lucide-react'
import { extractPropertyImageUrls } from '@/lib/storage'

interface PropertyCardProps {
  property: any
  isBusy: boolean
  onEdit: (property: any) => void
  onTogglePause: (property: any) => void
  onDelete: (property: any) => void
}

const STATUS_STYLES: Record<
  string,
  { label: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  approved: {
    label: 'Publicada',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    icon: CheckCircle2,
  },
  pending: {
    label: 'En revisión (pending)',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    icon: Clock,
  },
  paused: {
    label: 'Pausada',
    badgeClass: 'bg-neutral-700/40 text-neutral-300 border-neutral-600/40',
    icon: PauseCircle,
  },
  rejected: {
    label: 'Requiere ajustes',
    badgeClass: 'bg-red-500/15 text-red-300 border-red-500/30',
    icon: XCircle,
  },
}

export default function PropertyCard({
  property,
  isBusy,
  onEdit,
  onTogglePause,
  onDelete,
}: PropertyCardProps) {
  const statusKey = (property?.status || 'pending').toLowerCase()
  const statusConfig = STATUS_STYLES[statusKey] || STATUS_STYLES.pending
  const StatusIcon = statusConfig.icon

  const images: string[] = extractPropertyImageUrls(property)
  const coverUrl = images[0] || ''
  const photosCount = images.length
  const hasDiscoveryBonus = photosCount >= 5

  const price = property?.pricing?.price_per_night ?? property?.price_per_night ?? 0
  const currency = property?.pricing?.currency || 'USD'
  const address =
    property?.formatted_address ||
    property?.location?.full_address ||
    [property?.municipality, property?.state].filter(Boolean).join(', ') ||
    'Venezuela'

  return (
    <div className="p-4 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-colors rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      {/* Izquierda: Miniatura + Información */}
      <div className="flex items-start sm:items-center gap-4 min-w-0">
        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-neutral-950 border border-neutral-800 shrink-0 flex items-center justify-center">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={property?.name || 'Alojamiento'}
              className="w-full h-full object-cover"
              onError={(e) => {
                ;(e.currentTarget as HTMLImageElement).style.display = 'none'
              }}
            />
          ) : (
            <Building2 className="w-7 h-7 text-neutral-600" />
          )}
        </div>

        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm sm:text-base font-bold text-white truncate">
              {property?.name || property?.title || 'Alojamiento'}
            </h3>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusConfig.badgeClass}`}
            >
              <StatusIcon className="w-3 h-3" />
              {statusConfig.label}
            </span>
          </div>

          <p className="text-xs text-neutral-400 flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
            <span className="truncate">{address}</span>
          </p>

          <div className="flex items-center gap-3 flex-wrap pt-0.5 text-[11px]">
            <span className="inline-flex items-center gap-1 text-neutral-300">
              <ImageIcon className="w-3.5 h-3.5 text-rose-400" />
              {photosCount}/10 fotos
            </span>

            {hasDiscoveryBonus ? (
              <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                <Sparkles className="w-3 h-3" />
                +10 pts Discovery
              </span>
            ) : (
              <span className="text-neutral-500">
                Sube {5 - photosCount} foto(s) más para +10 pts
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Derecha: Tarifa + Controles */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between lg:justify-end gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-neutral-800/80">
        <div className="text-left sm:text-right lg:mr-2">
          <span className="text-base font-bold text-white">
            {currency === 'EUR' ? '€' : '$'}
            {price}
          </span>
          <span className="text-xs text-neutral-400"> / noche</span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onEdit(property)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 text-xs font-medium text-white transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 text-sky-400" />
            Editar
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => onTogglePause(property)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 text-xs font-medium text-amber-200 transition-colors cursor-pointer"
          >
            {isBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : statusKey === 'paused' ? (
              <PlayCircle className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <PauseCircle className="w-3.5 h-3.5 text-amber-400" />
            )}
            {statusKey === 'paused' ? 'Activar' : 'Pausar'}
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => onDelete(property)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 disabled:opacity-50 text-xs font-medium text-red-300 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Eliminar
          </button>
        </div>
      </div>
    </div>
  )
}