"use client"

import { useState, useEffect, useRef } from "react"
import { ChevronLeft, ChevronRight, Images, ShieldCheck, X } from "lucide-react"
import { animateGalleryNavigation } from "./detailAnimations"

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80"

interface PropertyGalleryProps {
  title: string
  images: string[]
  isVerified: boolean
  categoryLabel: string
  highlightTag?: string
}

export function PropertyGallery({
  title,
  images,
  isVerified,
  categoryLabel,
  highlightTag,
}: PropertyGalleryProps) {
  const safeImages = images.length > 0 ? images : [FALLBACK_IMAGE]
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)

  // Refs para animaciones con anime.js en galería principal y lightbox
  const mainImageRef = useRef<HTMLImageElement | null>(null)
  const mainCounterRef = useRef<HTMLSpanElement | null>(null)
  const mainPrevBtnRef = useRef<HTMLButtonElement | null>(null)
  const mainNextBtnRef = useRef<HTMLButtonElement | null>(null)

  const lbImageRef = useRef<HTMLImageElement | null>(null)
  const lbCounterRef = useRef<HTMLParagraphElement | null>(null)
  const lbPrevBtnRef = useRef<HTMLButtonElement | null>(null)
  const lbNextBtnRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    setActiveIndex(0)
    setLightboxOpen(false)
  }, [title, images.length])

  useEffect(() => {
    if (typeof window === "undefined") return
    safeImages.forEach((url) => {
      const preloader = new window.Image()
      preloader.src = url
    })
  }, [safeImages])

  const navigateGallery = (direction: 1 | -1, inLightbox = false) => {
    setActiveIndex((prev) => (prev + direction + safeImages.length) % safeImages.length)

    const buttonEl = inLightbox
      ? direction === 1
        ? lbNextBtnRef.current
        : lbPrevBtnRef.current
      : direction === 1
        ? mainNextBtnRef.current
        : mainPrevBtnRef.current

    const chevronEl = buttonEl ? buttonEl.querySelector("svg") : null
    const imageEl = inLightbox ? lbImageRef.current : mainImageRef.current
    const counterEl = inLightbox ? lbCounterRef.current : mainCounterRef.current

    requestAnimationFrame(() => {
      animateGalleryNavigation({
        buttonEl,
        chevronEl,
        imageEl,
        counterEl,
        direction,
      })
    })
  }

  const selectImageDirect = (nextIdx: number, inLightbox = false) => {
    if (nextIdx === activeIndex) return
    const direction: 1 | -1 = nextIdx > activeIndex ? 1 : -1
    setActiveIndex(nextIdx)

    const imageEl = inLightbox ? lbImageRef.current : mainImageRef.current
    const counterEl = inLightbox ? lbCounterRef.current : mainCounterRef.current

    requestAnimationFrame(() => {
      animateGalleryNavigation({
        buttonEl: null,
        chevronEl: null,
        imageEl,
        counterEl,
        direction,
      })
    })
  }

  useEffect(() => {
    if (!lightboxOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false)
      if (e.key === "ArrowRight") navigateGallery(1, true)
      if (e.key === "ArrowLeft") navigateGallery(-1, true)
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [lightboxOpen, safeImages.length])

  const secondaryIndices = safeImages
    .map((_, idx) => idx)
    .filter((idx) => idx !== activeIndex)
    .slice(0, 2)

  return (
    <section aria-label="Galería de fotografías" className="space-y-2.5">
      <div
        className={`grid grid-cols-1 gap-2.5 items-stretch ${
          secondaryIndices.length > 0 ? "lg:grid-cols-12" : ""
        }`}
      >
        {/* Foto principal */}
        <div
          className={`relative bg-neutral-100 rounded-2xl overflow-hidden border border-[#E5E5E5] h-[290px] sm:h-[390px] lg:h-[430px] group ${
            secondaryIndices.length > 0 ? "lg:col-span-8" : "lg:col-span-12"
          }`}
        >
          <img
            ref={mainImageRef}
            src={safeImages[activeIndex]}
            alt={`${title} - Fotografía ${activeIndex + 1} de ${safeImages.length}`}
            referrerPolicy="no-referrer"
            onError={(e) => {
              ;(e.target as HTMLImageElement).src = FALLBACK_IMAGE
            }}
            className="w-full h-full object-cover will-change-transform"
          />

          {/* Scrim inferior medido para legibilidad de controles */}
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />

          {/* Indicador superior discreto sobre la foto */}
          <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 pointer-events-none">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/65 backdrop-blur-sm text-white text-xs font-semibold">
              {isVerified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
              <span>{highlightTag || categoryLabel}</span>
            </span>

            <span
              ref={mainCounterRef}
              className="px-2.5 py-1 rounded-lg bg-black/65 backdrop-blur-sm text-white text-xs font-mono font-semibold tabular-nums will-change-transform"
            >
              {activeIndex + 1} / {safeImages.length}
            </span>
          </div>

          {/* Controles Anterior / Siguiente animados con anime.js */}
          {safeImages.length > 1 && (
            <>
              <button
                ref={mainPrevBtnRef}
                type="button"
                onClick={() => navigateGallery(-1, false)}
                aria-label="Fotografía anterior"
                className="absolute left-3 inset-y-0 my-auto w-10 h-10 rounded-full bg-white/95 hover:bg-white text-[#171717] shadow-md flex items-center justify-center will-change-transform cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                ref={mainNextBtnRef}
                type="button"
                onClick={() => navigateGallery(1, false)}
                aria-label="Siguiente fotografía"
                className="absolute right-3 inset-y-0 my-auto w-10 h-10 rounded-full bg-white/95 hover:bg-white text-[#171717] shadow-md flex items-center justify-center will-change-transform cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Pie de foto con botón de pantalla completa */}
          <div className="absolute inset-x-3.5 bottom-3.5 flex items-center justify-between gap-3">
            <p className="text-xs text-white/90 font-medium truncate">
              Vista {activeIndex + 1} · {title}
            </p>
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-[#171717] text-xs font-bold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Images className="w-3.5 h-3.5" />
              <span>Ver todas las fotos ({safeImages.length})</span>
            </button>
          </div>
        </div>

        {/* Columna derecha Bento (desktop) */}
        {secondaryIndices.length > 0 && (
          <div className="hidden lg:grid lg:col-span-4 grid-rows-2 gap-2.5 h-[430px]">
            {secondaryIndices.map((imgIdx, slot) => (
              <button
                key={`${safeImages[imgIdx]}-${imgIdx}`}
                type="button"
                onClick={() => selectImageDirect(imgIdx, false)}
                aria-label={`Seleccionar fotografía ${imgIdx + 1}`}
                className="relative w-full h-full rounded-2xl overflow-hidden border border-[#E5E5E5] bg-neutral-100 group text-left cursor-pointer"
              >
                <img
                  src={safeImages[imgIdx]}
                  alt={`${title} - Vista previa ${imgIdx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/65 to-transparent flex items-end justify-between px-3 pb-2.5">
                  <span className="text-[11px] font-semibold text-white">
                    {slot === 0 ? "Áreas y entorno" : "Detalles del alojamiento"}
                  </span>
                  <span className="text-[11px] font-mono text-white/85">
                    Foto {imgIdx + 1}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Tira compacta de miniaturas en móvil/tablet */}
      {safeImages.length > 1 && (
        <div className="flex lg:hidden gap-2 overflow-x-auto pb-0.5 scrollbar-none">
          {safeImages.map((imgUrl, idx) => (
            <button
              key={`mob-${imgUrl}-${idx}`}
              type="button"
              onClick={() => selectImageDirect(idx, false)}
              aria-label={`Ver fotografía ${idx + 1}`}
              className={`relative w-20 h-14 rounded-xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                activeIndex === idx
                  ? "border-[#171717] opacity-100"
                  : "border-transparent opacity-65 hover:opacity-100"
              }`}
            >
              <img
                src={imgUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox limpio de galería completa */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Galería completa de ${title}`}
          className="fixed inset-0 z-[80] bg-black/92 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-6"
        >
          <div className="flex items-center justify-between text-white">
            <div className="min-w-0">
              <p className="font-headline text-sm sm:text-base font-bold truncate">{title}</p>
              <p
                ref={lbCounterRef}
                className="text-xs text-white/70 font-mono tabular-nums will-change-transform"
              >
                Fotografía {activeIndex + 1} de {safeImages.length}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Cerrar galería"
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center my-4 min-h-0">
            <img
              ref={lbImageRef}
              src={safeImages[activeIndex]}
              alt={`${title} - Vista ampliada ${activeIndex + 1}`}
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full rounded-2xl object-contain will-change-transform"
            />
            {safeImages.length > 1 && (
              <>
                <button
                  ref={lbPrevBtnRef}
                  type="button"
                  onClick={() => navigateGallery(-1, true)}
                  aria-label="Foto anterior en galería"
                  className="absolute left-2 sm:left-4 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#171717] flex items-center justify-center shadow-lg will-change-transform cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  ref={lbNextBtnRef}
                  type="button"
                  onClick={() => navigateGallery(1, true)}
                  aria-label="Foto siguiente en galería"
                  className="absolute right-2 sm:right-4 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#171717] flex items-center justify-center shadow-lg will-change-transform cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          <div className="flex items-center justify-center gap-2 overflow-x-auto pb-1">
            {safeImages.map((imgUrl, idx) => (
              <button
                key={`lb-${imgUrl}-${idx}`}
                type="button"
                onClick={() => selectImageDirect(idx, true)}
                aria-label={`Ir a foto ${idx + 1}`}
                className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition-opacity cursor-pointer ${
                  activeIndex === idx
                    ? "border-white opacity-100"
                    : "border-transparent opacity-50 hover:opacity-85"
                }`}
              >
                <img
                  src={imgUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
