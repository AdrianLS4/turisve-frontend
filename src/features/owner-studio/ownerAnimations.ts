import { animate, createTimeline, stagger } from "animejs"

function isReducedMotionPreferred(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

export function animateOwnerStudioEntrance(rootEl: HTMLElement | null): void {
  if (!rootEl) return
  const gentle = isReducedMotionPreferred()
  const tl = createTimeline()

  const mediaEl = rootEl.querySelector("[data-studio-media]")
  const actionEls = rootEl.querySelectorAll("[data-studio-action]")
  const kpiEls = rootEl.querySelectorAll("[data-studio-kpi]")
  const blockEls = rootEl.querySelectorAll("[data-studio-block]")
  const barEls = rootEl.querySelectorAll("[data-studio-bar]")

  if (mediaEl) {
    tl.add(
      mediaEl,
      {
        opacity: [0, 1],
        scale: gentle ? [0.98, 1] : [0.95, 1],
        duration: gentle ? 260 : 480,
        ease: "outCubic",
      },
      0
    )
  }

  if (actionEls.length > 0) {
    tl.add(
      actionEls,
      {
        opacity: [0, 1],
        translateY: gentle ? [4, 0] : [10, 0],
        duration: gentle ? 240 : 400,
        delay: stagger(55),
        ease: "outCubic",
      },
      100
    )
  }

  if (kpiEls.length > 0) {
    tl.add(
      kpiEls,
      {
        opacity: [0, 1],
        translateY: gentle ? [6, 0] : [16, 0],
        duration: gentle ? 260 : 460,
        delay: stagger(60),
        ease: "outCubic",
      },
      140
    )
  }

  if (blockEls.length > 0) {
    tl.add(
      blockEls,
      {
        opacity: [0, 1],
        translateY: gentle ? [6, 0] : [16, 0],
        duration: gentle ? 280 : 480,
        delay: stagger(80),
        ease: "outCubic",
      },
      220
    )
  }

  if (barEls.length > 0) {
    tl.add(
      barEls,
      {
        scaleY: [0, 1],
        duration: gentle ? 240 : 520,
        delay: stagger(45),
        ease: "outCubic",
      },
      280
    )
  }
}

export function animateCounterElement(options: {
  el: HTMLElement | null
  target: number
  decimals?: number
  prefix?: string
  suffix?: string
  duration?: number
  delay?: number
}): void {
  const { el, target, decimals = 0, prefix = "", suffix = "", duration = 700, delay = 0 } = options
  if (!el) return

  const formatValue = (val: number) => {
    const formatted =
      decimals > 0
        ? val.toFixed(decimals)
        : Math.round(val).toLocaleString("en-US")
    return `${prefix}${formatted}${suffix}`
  }

  if (isReducedMotionPreferred()) {
    el.textContent = formatValue(target)
    return
  }

  const counter = { value: 0 }
  animate(counter, {
    value: target,
    duration,
    delay,
    ease: "outCubic",
    onUpdate: () => {
      el.textContent = formatValue(counter.value)
    },
    onComplete: () => {
      el.textContent = formatValue(target)
    },
  })
}

export function animateChartBarsWave(containerEl: HTMLElement | null): void {
  if (!containerEl) return
  const gentle = isReducedMotionPreferred()
  const bars = containerEl.querySelectorAll("[data-studio-bar]")
  const labels = containerEl.querySelectorAll("[data-studio-bar-val]")

  if (bars.length > 0) {
    animate(bars, {
      scaleY: [0.15, 1],
      duration: gentle ? 220 : 460,
      delay: stagger(40),
      ease: "outBack(1.2)",
    })
  }

  if (labels.length > 0) {
    animate(labels, {
      opacity: [0.3, 1],
      translateY: [6, 0],
      duration: gentle ? 180 : 340,
      delay: stagger(40),
      ease: "outCubic",
    })
  }
}

export function animatePauseToggleEffect(options: {
  buttonEl: HTMLElement | null
  statusBadgeEl: HTMLElement | null
  ringEl: HTMLElement | null
  heroCardEl: HTMLElement | null
  isNowPaused: boolean
}): void {
  const { buttonEl, statusBadgeEl, ringEl, heroCardEl } = options
  const gentle = isReducedMotionPreferred()
  const tl = createTimeline()

  if (buttonEl) {
    tl.add(
      buttonEl,
      {
        scale: [1, 0.94, 1.04, 1],
        duration: gentle ? 240 : 420,
        ease: "outBack(1.8)",
      },
      0
    )
  }

  if (statusBadgeEl) {
    tl.add(
      statusBadgeEl,
      {
        scale: [0.9, 1.08, 1],
        duration: gentle ? 260 : 460,
        ease: "outBack(2)",
      },
      40
    )
  }

  if (ringEl) {
    tl.add(
      ringEl,
      {
        scale: [0.9, gentle ? 1.25 : 1.55],
        opacity: [0.9, 0],
        duration: gentle ? 340 : 540,
        ease: "outCubic",
      },
      40
    )
  }

  if (heroCardEl && !gentle) {
    tl.add(
      heroCardEl,
      {
        scale: [1, 0.994, 1],
        duration: 380,
        ease: "outCubic",
      },
      0
    )
  }
}

export function animateEditSavedFeedback(options: {
  toastEl: HTMLElement | null
  titleEl: HTMLElement | null
  priceEl: HTMLElement | null
}): void {
  const { toastEl, titleEl, priceEl } = options
  const gentle = isReducedMotionPreferred()

  if (toastEl) {
    animate(toastEl, {
      opacity: [0, 1],
      translateY: [-10, 0],
      duration: gentle ? 200 : 360,
      ease: "outCubic",
    })
  }

  if (titleEl && !gentle) {
    animate(titleEl, {
      scale: [1, 1.03, 1],
      duration: 420,
      ease: "outCubic",
    })
  }

  if (priceEl && !gentle) {
    animate(priceEl, {
      scale: [1, 1.12, 1],
      duration: 460,
      ease: "outBack(1.8)",
    })
  }
}

export function animateModalPopIn(modalCardEl: HTMLElement | null): void {
  if (!modalCardEl) return
  const gentle = isReducedMotionPreferred()
  animate(modalCardEl, {
    opacity: [0, 1],
    scale: gentle ? [0.98, 1] : [0.94, 1],
    translateY: gentle ? [4, 0] : [14, 0],
    duration: gentle ? 180 : 320,
    ease: "outCubic",
  })
}

export function animateDeleteWarningModal(modalCardEl: HTMLElement | null): void {
  if (!modalCardEl) return
  const gentle = isReducedMotionPreferred()
  animateModalPopIn(modalCardEl)

  const iconEl = modalCardEl.querySelector("[data-delete-icon]")
  if (iconEl && !gentle) {
    animate(iconEl, {
      rotate: [0, -10, 10, -6, 4, 0],
      duration: 520,
      delay: 120,
      ease: "outCubic",
    })
  }
}

export function animatePropertyDeleteExit(
  rootEl: HTMLElement | null,
  onDone: () => void
): void {
  if (!rootEl || isReducedMotionPreferred()) {
    onDone()
    return
  }

  animate(rootEl, {
    opacity: [1, 0],
    scale: [1, 0.96],
    translateY: [0, 14],
    duration: 320,
    ease: "inCubic",
    onComplete: () => {
      onDone()
    },
  })
}
