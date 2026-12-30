import { animate, createTimeline, stagger } from "animejs"

type CancelableAnim = { cancel?: () => void }
const activeChannels = new Map<string, CancelableAnim>()

function registerChannel(channel: string, instance: CancelableAnim): void {
  const prev = activeChannels.get(channel)
  if (prev && typeof prev.cancel === "function") {
    prev.cancel()
  }
  activeChannels.set(channel, instance)
}

function isReducedMotionPreferred(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/**
 * 1. Animación del botón Guardar Favorito
 *    Corazón elástico + onda expansiva + ráfaga radial de 8 partículas al activar.
 */
export function animateFavoriteToggle(options: {
  buttonEl: HTMLElement | null
  iconEl: Element | null
  ringEl: HTMLElement | null
  particles: HTMLElement[]
  isNowFavorite: boolean
}): void {
  const { buttonEl, iconEl, ringEl, particles, isNowFavorite } = options
  const gentle = isReducedMotionPreferred()
  const tl = createTimeline()
  registerChannel("favorite", tl)

  if (isNowFavorite) {
    if (buttonEl) {
      tl.add(
        buttonEl,
        {
          scale: gentle ? [1, 0.96, 1.04, 1] : [1, 0.9, 1.08, 0.98, 1],
          duration: gentle ? 320 : 480,
          ease: "outBack(2)",
        },
        0
      )
    }

    if (iconEl) {
      tl.add(
        iconEl,
        {
          scale: gentle ? [1, 1.35, 1] : [1, 1.7, 0.82, 1.22, 1],
          rotate: gentle ? [0, -8, 0] : [0, -20, 14, -6, 0],
          duration: gentle ? 380 : 640,
          ease: "outElastic(1, 0.52)",
        },
        0
      )
    }

    if (ringEl) {
      tl.add(
        ringEl,
        {
          scale: [0.45, gentle ? 1.8 : 2.5],
          opacity: [0.95, 0],
          duration: gentle ? 420 : 580,
          ease: "outCubic",
        },
        0
      )
    }

    if (particles.length > 0) {
      particles.forEach((dot, idx) => {
        const angle = (Math.PI * 2 * idx) / particles.length - Math.PI / 8
        const baseRadius = gentle ? 22 : 34
        const radius = baseRadius + (idx % 2) * 12
        const tx = Math.cos(angle) * radius
        const ty = Math.sin(angle) * radius

        tl.add(
          dot,
          {
            translateX: [0, tx],
            translateY: [0, ty],
            scale: [0.25, 1.3, 0],
            opacity: [0, 1, 0],
            duration: gentle ? 440 : 660,
            ease: "outCubic",
          },
          15
        )
      })
    }
  } else {
    if (buttonEl) {
      tl.add(
        buttonEl,
        {
          scale: [1, 0.92, 1.03, 1],
          duration: 320,
          ease: "outQuad",
        },
        0
      )
    }
    if (iconEl) {
      tl.add(
        iconEl,
        {
          scale: [1, 0.72, 1.08, 1],
          rotate: [0, 14, -5, 0],
          duration: 360,
          ease: "outQuad",
        },
        0
      )
    }
  }
}

/**
 * 2. Animación de botones Siguiente / Anterior en imágenes + deslizamiento direccional fluido
 */
export function animateGalleryNavigation(options: {
  buttonEl: HTMLElement | null
  chevronEl: Element | null
  imageEl: HTMLElement | null
  counterEl: HTMLElement | null
  direction: 1 | -1
}): void {
  const { buttonEl, chevronEl, imageEl, counterEl, direction } = options
  const gentle = isReducedMotionPreferred()
  const tl = createTimeline()
  registerChannel("gallery", tl)

  if (buttonEl) {
    tl.add(
      buttonEl,
      {
        scale: [1, 0.82, 1.14, 1],
        duration: 380,
        ease: "outBack(2.2)",
      },
      0
    )
  }

  if (chevronEl) {
    tl.add(
      chevronEl,
      {
        translateX: [0, direction * 7, 0],
        duration: 340,
        ease: "outCubic",
      },
      0
    )
  }

  if (imageEl) {
    tl.add(
      imageEl,
      {
        translateX: [direction * (gentle ? 24 : 78), 0],
        scale: [gentle ? 1.02 : 1.06, 1],
        opacity: [0.22, 1],
        duration: gentle ? 340 : 520,
        ease: "outCubic",
      },
      0
    )
  }

  if (counterEl) {
    tl.add(
      counterEl,
      {
        scale: [0.8, 1.18, 1],
        translateY: [direction * -10, 0],
        opacity: [0.25, 1],
        duration: 360,
        ease: "outBack(1.8)",
      },
      20
    )
  }
}

/**
 * 3a. Entrada animada del desglose financiero al seleccionar fechas
 */
export function animateQuoteBreakdown(containerEl: HTMLElement | null): void {
  if (!containerEl) return
  const gentle = isReducedMotionPreferred()
  const anim = animate(containerEl, {
    translateY: [gentle ? 6 : 16, 0],
    scale: [0.97, 1],
    opacity: [0.25, 1],
    duration: gentle ? 260 : 420,
    ease: "outCubic",
  })
  registerChannel("quote", anim)
}

/**
 * 3b. Transición positiva de Solicitar Reserva -> Estado Confirmado
 */
export function animateBookingPositiveState(options: {
  buttonEl: HTMLElement | null
  buttonCheckEl: Element | null
  successCardEl: HTMLElement | null
  successBadgeEl: HTMLElement | null
  successRingEl: HTMLElement | null
  celebrationDots: HTMLElement[]
}): void {
  const {
    buttonEl,
    buttonCheckEl,
    successCardEl,
    successBadgeEl,
    successRingEl,
    celebrationDots,
  } = options
  const gentle = isReducedMotionPreferred()
  const tl = createTimeline()
  registerChannel("booking", tl)

  if (buttonEl) {
    tl.add(
      buttonEl,
      {
        scale: [1, 0.92, 1.06, 0.99, 1],
        duration: 540,
        ease: "outElastic(1, 0.62)",
      },
      0
    )
  }

  if (buttonCheckEl) {
    tl.add(
      buttonCheckEl,
      {
        scale: [0, 1.45, 0.88, 1.1, 1],
        rotate: [-30, 10, 0],
        duration: 580,
        ease: "outBack(2.2)",
      },
      40
    )
  }

  if (successCardEl) {
    tl.add(
      successCardEl,
      {
        translateY: [gentle ? 10 : 24, 0],
        scale: [0.93, 1.02, 1],
        opacity: [0, 1],
        duration: 540,
        ease: "outBack(1.4)",
      },
      30
    )

    const items = successCardEl.querySelectorAll<HTMLElement>("[data-booking-step]")
    if (items.length > 0) {
      tl.add(
        items,
        {
          translateY: [12, 0],
          opacity: [0, 1],
          duration: 380,
          delay: stagger(90),
          ease: "outCubic",
        },
        150
      )
    }
  }

  if (successBadgeEl) {
    tl.add(
      successBadgeEl,
      {
        scale: [0.2, 1.35, 0.9, 1.08, 1],
        rotate: [-22, 10, 0],
        duration: 620,
        ease: "outElastic(1, 0.55)",
      },
      70
    )
  }

  if (successRingEl) {
    tl.add(
      successRingEl,
      {
        scale: [0.5, 2.4],
        opacity: [0.9, 0],
        duration: 680,
        ease: "outCubic",
      },
      80
    )
  }

  if (celebrationDots.length > 0) {
    celebrationDots.forEach((dot, idx) => {
      const ratio = idx / Math.max(1, celebrationDots.length - 1)
      const spread = (-78 + ratio * 156) * (gentle ? 0.55 : 1)
      const peakLift = (-34 - (idx % 4) * 10) * (gentle ? 0.6 : 1)
      tl.add(
        dot,
        {
          translateX: [0, spread],
          translateY: [0, peakLift, peakLift + 22],
          scale: [0.2, 1.35, 0],
          opacity: [0, 1, 0],
          duration: gentle ? 560 : 860,
          ease: "outCubic",
        },
        60 + idx * 20
      )
    })
  }
}

/**
 * 4. Animación al publicar una reseña (botón + banner + nueva tarjeta destacada + promedio)
 */
export function animateReviewPublished(options: {
  buttonEl: HTMLElement | null
  feedbackEl: HTMLElement | null
  firstReviewCardEl: HTMLElement | null
  ratingScoreEl: HTMLElement | null
}): void {
  const { buttonEl, feedbackEl, firstReviewCardEl, ratingScoreEl } = options
  const gentle = isReducedMotionPreferred()
  const tl = createTimeline()
  registerChannel("review", tl)

  if (buttonEl) {
    tl.add(
      buttonEl,
      {
        scale: [1, 0.9, 1.09, 1],
        duration: 480,
        ease: "outBack(2.2)",
      },
      0
    )
  }

  if (feedbackEl) {
    tl.add(
      feedbackEl,
      {
        translateY: [12, 0],
        scale: [0.95, 1],
        opacity: [0, 1],
        duration: 420,
        ease: "outCubic",
      },
      40
    )
  }

  if (firstReviewCardEl) {
    tl.add(
      firstReviewCardEl,
      {
        translateY: [gentle ? -10 : -28, 0],
        scale: [0.91, 1.03, 1],
        opacity: [0, 1],
        duration: 620,
        ease: "outBack(1.5)",
      },
      50
    )

    const starBadge = firstReviewCardEl.querySelector<HTMLElement>("[data-review-star]")
    if (starBadge) {
      tl.add(
        starBadge,
        {
          scale: [0.35, 1.48, 0.9, 1.12, 1],
          rotate: [-14, 8, 0],
          duration: 580,
          ease: "outElastic(1, 0.55)",
        },
        160
      )
    }
  }

  if (ratingScoreEl) {
    tl.add(
      ratingScoreEl,
      {
        scale: [1, 1.28, 0.95, 1.06, 1],
        duration: 500,
        ease: "outBack(2)",
      },
      90
    )
  }
}
