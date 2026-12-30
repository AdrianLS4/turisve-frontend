"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Settings,
  Star,
  Clock,
  ShieldCheck,
  MessageCircle,
  Loader2,
  ArrowLeft,
  Camera,
  Lock,
  Bell,
  Pencil,
  Check,
  FileText,
} from "lucide-react"
import {
  getMyProfile,
  updateMyProfile,
  getMyProperties,
  getHostMetrics,
  getMyDocumentSignedUrl,
  extractApiErrorMessage,
} from "@/shared/services/api"

interface UserProfileProps {
  onBack?: () => void
  onSelectProperty?: (propertyId: string) => void
}

interface CatalogItem {
  id: string
  name: string
  isVerified: boolean
  status: string
  leads: string
  imageUrl: string
  category: string
  state: string
  municipality: string
}

interface ProfileState {
  id: string
  role: "tourist" | "owner" | "admin"
  full_name: string
  email: string
  whatsapp_official: string
  username: string
  profile_image_url: string
  hasBusinessDocument: boolean
  hostRating: number | null
  reviewCount: number | null
  responseRate: string | null
  responseTimeText: string | null
  totalLeads: number | null
}

/**
 * TurisVE - Vista de Perfil Editorial (Port 1:1 de ProfileScreen.kt + SettingsScreen.kt)
 * Soporta Turista y Anfitrión (Owner) con métricas ejecutivas, grilla 3:4 y configuración inline.
 */
export function UserProfile({ onBack, onSelectProperty }: UserProfileProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [showSettings, setShowSettings] = useState(false)
  const [gearRotated, setGearRotated] = useState(false)

  // Estado de perfil sincronizado con /profiles/me
  const [profile, setProfile] = useState<ProfileState>({
    id: "",
    role: "tourist",
    full_name: "",
    email: "",
    whatsapp_official: "+58",
    username: "",
    profile_image_url: "",
    hasBusinessDocument: false,
    hostRating: null,
    reviewCount: null,
    responseRate: null,
    responseTimeText: null,
    totalLeads: null,
  })

  // Propiedades del anfitrión (grilla 3 columnas)
  const [ownerProperties, setOwnerProperties] = useState<CatalogItem[]>([])

  // Estados de la vista de Configuración
  const [isEditingUsername, setIsEditingUsername] = useState(false)
  const [usernameInput, setUsernameInput] = useState("")
  const [whatsappInput, setWhatsappInput] = useState("+58")
  const [notifWhatsapp, setNotifWhatsapp] = useState(true)
  const [notifEmail, setNotifEmail] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)

  useEffect(() => {
    let isMounted = true
    setLoading(true)

    const loadProfileData = async () => {
      try {
        const data = await getMyProfile()
        if (!isMounted || !data) return

        const localEmail =
          typeof window !== "undefined" ? localStorage.getItem("user-email") || "" : ""
        const resolvedEmail = data.email || localEmail
        const fallbackHandle = resolvedEmail ? resolvedEmail.split("@")[0] : "usuario"
        const resolvedUsername = data.username || `@${fallbackHandle}`
        const resolvedPhone =
          data.phone || data.business_profile?.whatsapp_official || data.whatsapp_official || "+58"
        const isOwner = Boolean(data.is_owner || data.role === "owner" || data.role === "admin")
        const resolvedRole: "tourist" | "owner" | "admin" =
          data.role === "admin" ? "admin" : isOwner ? "owner" : "tourist"

        let resolvedRating: number | null = null
        let resolvedReviewCount: number | null = null
        let resolvedResponseRate: string | null = null
        let resolvedResponseTime: string | null = null
        let resolvedLeads: number | null = null

        if (isOwner) {
          const [propsRes, metricsRes] = await Promise.all([
            getMyProperties().catch(() => []),
            data.id ? getHostMetrics(data.id).catch(() => null) : Promise.resolve(null),
          ])

          // Sección 5.4: GET /profiles/{owner_id}/host-metrics (nunca ?? 5.0)
          if (metricsRes) {
            resolvedRating =
              typeof metricsRes.host_rating === "number" ? metricsRes.host_rating : null
            resolvedReviewCount =
              typeof metricsRes.review_count === "number" ? metricsRes.review_count : null
            resolvedResponseRate =
              typeof metricsRes.response_rate === "string" && metricsRes.response_rate.trim()
                ? metricsRes.response_rate.trim()
                : null
            resolvedResponseTime =
              typeof metricsRes.response_time_text === "string" &&
              metricsRes.response_time_text.trim()
                ? metricsRes.response_time_text.trim()
                : null
          }

          // Sección 8.3: GET /properties/me ya incluye total_clicks embebido ("—" si viene null)
          if (isMounted && Array.isArray(propsRes) && propsRes.length > 0) {
            let hasAnyValidClicks = false
            let leadsSum = 0

            const itemsWithLeads = propsRes.map((prop: any) => {
              const hasClicks = typeof prop.total_clicks === "number"
              if (hasClicks) {
                hasAnyValidClicks = true
                leadsSum += prop.total_clicks
              }
              const firstImg =
                prop.image_url ||
                (Array.isArray(prop.image_urls) && prop.image_urls[0]) ||
                (Array.isArray(prop.images) &&
                  (prop.images[0]?.image_url || prop.images[0]?.url || prop.images[0])) ||
                ""
              return {
                id: String(prop.id),
                name: prop.name || prop.title || "Hospedaje",
                isVerified: Boolean(prop.is_verified) && prop.status === "approved",
                status: prop.status || "approved",
                leads: hasClicks ? String(prop.total_clicks) : "—",
                imageUrl: typeof firstImg === "string" ? firstImg : "",
                category: prop.category || "posada",
                state: prop.state || "",
                municipality: prop.municipality || "",
              }
            })

            setOwnerProperties(itemsWithLeads)
            resolvedLeads = hasAnyValidClicks ? leadsSum : null
          } else if (isMounted) {
            resolvedLeads = 0
          }
        }

        if (isMounted) {
          setProfile({
            id: data.id || "",
            role: resolvedRole,
            full_name: data.full_name || "",
            email: resolvedEmail,
            whatsapp_official: resolvedPhone,
            username: resolvedUsername,
            profile_image_url: data.profile_image_url || data.avatar_url || "",
            hasBusinessDocument: Boolean(data.business_profile?.document_file_url),
            hostRating: resolvedRating,
            reviewCount: resolvedReviewCount,
            responseRate: resolvedResponseRate,
            responseTimeText: resolvedResponseTime,
            totalLeads: resolvedLeads,
          })
          setUsernameInput(resolvedUsername)
          setWhatsappInput(resolvedPhone)
        }
      } catch (err) {
        console.warn("Error al cargar perfil:", err)
        if (isMounted) {
          const localEmail =
            typeof window !== "undefined" ? localStorage.getItem("user-email") || "" : ""
          const fallbackHandle = localEmail ? localEmail.split("@")[0] : "usuario"
          setProfile((prev) => ({
            ...prev,
            email: localEmail,
            username: prev.username || `@${fallbackHandle}`,
          }))
          setUsernameInput(`@${fallbackHandle}`)
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadProfileData()

    return () => {
      isMounted = false
    }
  }, [])

  const formattedUsername = profile.username
    ? profile.username.startsWith("@")
      ? profile.username
      : `@${profile.username}`
    : "@usuario"

  const avatarInitials =
    profile.role === "owner"
      ? (profile.full_name.trim().slice(0, 2) || "TU").toUpperCase()
      : (profile.username.replace(/^@/, "").trim().slice(0, 2) || "TU").toUpperCase()

  const handleOpenSettings = () => {
    setGearRotated((prev) => !prev)
    setFeedbackMsg(null)
    setTimeout(() => {
      setShowSettings(true)
    }, 180)
  }

  const handleSaveUsernameInline = async () => {
    if (!usernameInput.trim()) return
    setIsEditingUsername(false)
    setIsSubmitting(true)
    setFeedbackMsg(null)
    try {
      await updateMyProfile({ username: usernameInput.trim() })
      setProfile((prev) => ({ ...prev, username: usernameInput.trim() }))
      setFeedbackMsg({ type: "success", text: "Username actualizado correctamente." })
    } catch {
      setProfile((prev) => ({ ...prev, username: usernameInput.trim() }))
      setFeedbackMsg({ type: "success", text: "Username actualizado localmente." })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setFeedbackMsg(null)

    try {
      // Sección 5.2: PUT /profiles/me acepta full_name, username, phone, profile_image_url
      const payload = {
        username: usernameInput.trim().replace(/^@/, "") || undefined,
        phone: whatsappInput.trim() || undefined,
        profile_image_url: profile.profile_image_url || undefined,
      }
      await updateMyProfile(payload)
      setProfile((prev) => ({
        ...prev,
        username: usernameInput.trim() || prev.username,
        whatsapp_official: whatsappInput.trim(),
      }))
      setFeedbackMsg({ type: "success", text: "Cambios guardados correctamente." })
    } catch (err: any) {
      setFeedbackMsg({
        type: "error",
        text: extractApiErrorMessage(err, "No se pudieron guardar los cambios."),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Sección 5.6: Solicitar URL firmada temporal (60s) sin cachear ni loguear
  const handleViewFiscalDocument = async () => {
    setFeedbackMsg(null)
    try {
      const res = await getMyDocumentSignedUrl()
      if (res?.url) {
        window.open(res.url, "_blank", "noopener,noreferrer")
      }
    } catch (err: any) {
      setFeedbackMsg({
        type: "error",
        text: extractApiErrorMessage(err, "No se pudo obtener el comprobante fiscal."),
      })
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("sb-access-token")
    localStorage.removeItem("user-email")
    window.location.reload()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center text-[#737373] gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#111111]" />
        <span className="text-xs font-mono uppercase tracking-wider">Cargando perfil...</span>
      </div>
    )
  }

  // =========================================================================
  // SUB-VISTA DE CONFIGURACIÓN (Port 1:1 de SettingsScreen.kt)
  // =========================================================================
  if (showSettings) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex flex-col max-w-lg mx-auto">
        {/* Sticky Header */}
        <header className="sticky top-0 z-10 h-14 bg-white border-b border-[#E5E5E5] px-4 flex items-center gap-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setShowSettings(false)}
            className="w-9 h-9 rounded-[6px] flex items-center justify-center text-[#111111] hover:bg-neutral-100 transition-colors cursor-pointer"
            aria-label="Volver al perfil"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-[17px] font-bold text-[#111111] tracking-[-0.2px]">
            Configuración
          </h1>
        </header>

        <form onSubmit={handleSaveSettings} className="flex-1 flex flex-col">
          <div className="flex-1 px-5 py-6 space-y-8">
            {/* Cabecera Avatar + Username Inline */}
            <div className="flex flex-col items-center">
              <div className="relative w-24 h-24 rounded-full bg-[#E4E4E7] border-[1.5px] border-[#E5E5E5] overflow-hidden flex items-center justify-center">
                {profile.profile_image_url ? (
                  <img
                    src={profile.profile_image_url}
                    alt="Foto de perfil"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[28px] font-bold font-mono text-[#111111]">
                    {avatarInitials}
                  </span>
                )}
                <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                  <Camera className="w-7 h-7 text-white" />
                </div>
              </div>

              <div className="mt-3.5 w-full flex flex-col items-center">
                {isEditingUsername ? (
                  <div className="flex items-center gap-2 w-full max-w-xs">
                    <input
                      type="text"
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="@username"
                      className="flex-1 px-3 py-2 bg-white border border-[#111111] rounded-[6px] text-sm font-medium text-[#111111] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveUsernameInline}
                      disabled={isSubmitting}
                      className="w-10 h-10 rounded-full bg-[#EEF2E8] border-[1.5px] border-[#2D5A27] flex items-center justify-center text-[#2D5A27] cursor-pointer"
                      aria-label="Confirmar username"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingUsername(true)}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-[8px] bg-white border border-[#E5E5E5] hover:border-[#111111] transition-colors cursor-pointer"
                  >
                    <span className="text-[17px] font-bold text-[#111111]">
                      {usernameInput || formattedUsername}
                    </span>
                    <Pencil className="w-3.5 h-3.5 text-[#737373]" />
                    <span className="text-[11px] font-mono font-medium text-[#737373]">
                      Edita tu username
                    </span>
                  </button>
                )}

                {profile.role === "owner" && profile.full_name && (
                  <p className="mt-1.5 text-[13px] text-[#737373]">{profile.full_name}</p>
                )}
              </div>
            </div>

            {feedbackMsg && (
              <div
                className={`px-3.5 py-2.5 rounded-[6px] text-xs font-medium border ${
                  feedbackMsg.type === "success"
                    ? "bg-[#F0F5EE] border-[#2D5A27]/30 text-[#1E3F1A]"
                    : "bg-[#FFF1F0] border-[#FF4D4F] text-[#FF5252]"
                }`}
              >
                {feedbackMsg.text}
              </div>
            )}

            {/* SECCIÓN 1: DATOS DE CONTACTO & SEGURIDAD */}
            <section className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-[#E5E5E5]">
                <Lock className="w-3.5 h-3.5 text-[#737373]" />
                <h2 className="text-[11px] font-mono font-bold text-[#737373] tracking-[0.8px] uppercase">
                  DATOS DE CONTACTO & SEGURIDAD
                </h2>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-[#737373] tracking-[0.5px] uppercase mb-1.5">
                  WHATSAPP OFICIAL DE RESERVAS
                </label>
                <input
                  type="text"
                  value={whatsappInput}
                  onChange={(e) => setWhatsappInput(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="+584121234567"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-[6px] text-sm text-[#111111] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-[13px] font-bold text-[#111111] mb-1.5">
                  Correo Electrónico
                </label>
                <div className="w-full px-3.5 py-3 rounded-[6px] bg-[#E4E4E7] border border-[#E5E5E5] text-sm text-[#737373]">
                  {profile.email || "sin-correo@turisve.com"}
                </div>
                <p className="mt-1 text-[11px] text-[#737373]">
                  Contacta a soporte para cambiar tu correo institucional.
                </p>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                {profile.hasBusinessDocument && (
                  <button
                    type="button"
                    onClick={handleViewFiscalDocument}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-white border border-[#E5E5E5] text-[12px] font-bold text-[#111111] hover:border-[#111111] transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Ver Comprobante Fiscal</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isSubmitting}
                  className="px-3.5 py-2 rounded-[6px] bg-[#FFF1F0] border border-[#FF4D4F] text-[12px] font-bold text-[#FF5252] hover:bg-[#ffe4e2] transition-colors cursor-pointer"
                >
                  Cerrar Sesión
                </button>
              </div>
            </section>

            {/* SECCIÓN 2: PREFERENCIAS DE ALERTAS */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-[#E5E5E5]">
                <Bell className="w-3.5 h-3.5 text-[#737373]" />
                <h2 className="text-[11px] font-mono font-bold text-[#737373] tracking-[0.8px] uppercase">
                  PREFERENCIAS DE ALERTAS
                </h2>
              </div>

              <div className="flex items-center justify-between gap-4 py-2 border-b border-[#E5E5E5]">
                <div>
                  <p className="text-[14px] font-bold text-[#111111]">Alertas por WhatsApp</p>
                  <p className="text-[12px] text-[#737373] leading-4 mt-0.5">
                    Recibe mensajes instantáneos cuando un huésped consulte disponibilidad.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifWhatsapp}
                  onClick={() => setNotifWhatsapp(!notifWhatsapp)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    notifWhatsapp ? "bg-[#111111]" : "bg-[#E4E4E7]"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      notifWhatsapp ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 py-2">
                <div>
                  <p className="text-[14px] font-bold text-[#111111]">Resumen por Correo</p>
                  <p className="text-[12px] text-[#737373] leading-4 mt-0.5">
                    Estadísticas semanales y actualizaciones de la plataforma TurisVE.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifEmail}
                  onClick={() => setNotifEmail(!notifEmail)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    notifEmail ? "bg-[#111111]" : "bg-[#E4E4E7]"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      notifEmail ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </section>
          </div>

          {/* Sticky Footer Guardar */}
          <div className="sticky bottom-16 bg-white border-t border-[#E5E5E5] p-4">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 rounded-[6px] bg-[#111111] hover:bg-neutral-800 disabled:bg-[#737373] text-white text-[15px] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? "Guardando cambios..." : "Guardar Cambios de Perfil"}
            </button>
          </div>
        </form>
      </div>
    )
  }

  // =========================================================================
  // VISTA PRINCIPAL DE PERFIL EDITORIAL (Port 1:1 de ProfileScreen.kt)
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111111]">
      <div className="max-w-lg mx-auto px-4 pt-9 pb-16 flex flex-col items-center">
        {/* HEADER LIMPIO EDITORIAL */}
        <div className="relative w-full flex flex-col items-center">
          {/* Botón Volver sutil arriba a la izquierda si se provee */}
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="absolute left-0 top-0 w-9 h-9 rounded-full flex items-center justify-center text-[#111111] hover:bg-neutral-200/60 transition-colors cursor-pointer"
              aria-label="Volver"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          {/* Botón Tuerca de Configuración (.btn-settings-gear: sin borde, circular, rotación 90deg) */}
          <button
            type="button"
            onClick={handleOpenSettings}
            className="absolute right-0 top-0 w-9 h-9 rounded-full bg-transparent flex items-center justify-center text-[#111111] hover:bg-neutral-200/60 transition-colors cursor-pointer group"
            aria-label="Configuración"
          >
            <Settings
              className="w-[22px] h-[22px] transition-transform duration-400 ease-in-out group-hover:rotate-90"
              style={{ transform: gearRotated ? "rotate(90deg)" : undefined }}
            />
          </button>

          {/* Avatar Circular Limpio 90x90 */}
          <div className="w-[90px] h-[90px] rounded-full bg-[#E4E4E7] border border-[#E5E5E5] overflow-hidden flex items-center justify-center">
            {profile.profile_image_url ? (
              <img
                src={profile.profile_image_url}
                alt="Foto de perfil"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-[30px] font-bold font-mono text-[#111111]">
                {avatarInitials}
              </span>
            )}
          </div>

          {/* Nombre / Username según Rol */}
          <div className="mt-3 flex flex-col items-center text-center">
            {profile.role === "owner" ? (
              <>
                <h1 className="text-[24px] font-extrabold text-[#111111] tracking-[-0.5px] leading-tight">
                  {profile.full_name || formattedUsername}
                </h1>
                <p className="mt-0.5 text-[13px] font-mono text-[#737373]">
                  {formattedUsername}
                </p>
              </>
            ) : (
              <h1 className="text-[24px] font-extrabold text-[#111111] tracking-[-0.5px] leading-tight">
                {formattedUsername}
              </h1>
            )}
          </div>
        </div>

        {/* CUERPO SEGÚN ROL (RBAC) */}
        <div className="w-full mt-7">
          {profile.role === "tourist" ? (
            /* PANEL TURISTA (TouristProfilePanel 1:1) */
            <div className="w-full pt-8 pb-5 flex flex-col items-center text-center">
              <p className="max-w-[280px] text-[13px] leading-[20px] text-[#71717A]">
                TurisVE opera como un ecosistema dual. Si administras una propiedad, puedes
                integrar tus espacios al catálogo.
              </p>

              <button
                type="button"
                onClick={() => router.push("/onboarding-empresa")}
                className="mt-3.5 p-1 text-[12px] font-mono font-bold tracking-[0.5px] text-[#111111] underline underline-offset-4 hover:text-[#2D5A27] transition-colors cursor-pointer"
              >
                HABILITAR INFRAESTRUCTURA DE ANFITRIÓN
              </button>
            </div>
          ) : (
            /* PANEL ANFITRIÓN / OWNER (OwnerProfilePanel 1:1) */
            <div className="w-full flex flex-col">
              {/* Fila de Métricas Técnicas Limpias (owner-stats-row) */}
              <div className="w-full pb-5 flex items-center justify-center gap-9">
                {/* Reputación (host_rating real o "Sin reseñas aún", nunca 5.0 falso) */}
                <div className="flex flex-col items-center">
                  {profile.hostRating !== null ? (
                    <div className="flex items-center gap-1">
                      <span className="text-[24px] font-extrabold text-[#111111] leading-none">
                        {profile.hostRating.toFixed(1)}
                      </span>
                      <Star className="w-4 h-4 text-[#F59E0B] fill-[#F59E0B]" />
                    </div>
                  ) : (
                    <span className="text-[13px] font-bold text-[#737373] leading-6">
                      Sin reseñas aún
                    </span>
                  )}
                  <span className="mt-1 text-[10px] font-mono text-[#71717A] tracking-wide">
                    {profile.reviewCount !== null && profile.reviewCount > 0
                      ? `REPUTACIÓN (${profile.reviewCount})`
                      : "REPUTACIÓN"}
                  </span>
                </div>

                {/* Leads Totales ("—" si total_clicks viene null) */}
                <div className="flex flex-col items-center">
                  <span className="text-[24px] font-extrabold text-[#111111] leading-none">
                    {profile.totalLeads !== null ? profile.totalLeads : "—"}
                  </span>
                  <span className="mt-1 text-[10px] font-mono text-[#71717A] tracking-wide">
                    LEADS TOTALES
                  </span>
                </div>
              </div>

              {/* Badges de respuesta del anfitrión (solo visibles si no vienen null) */}
              {(profile.responseRate || profile.responseTimeText) && (
                <div className="w-full pb-7 flex flex-wrap items-center justify-center gap-2">
                  {profile.responseRate && (
                    <span className="px-2.5 py-1 rounded-full bg-white border border-[#E5E5E5] text-[11px] font-mono font-bold text-[#111111]">
                      Tasa de respuesta: {profile.responseRate}
                    </span>
                  )}
                  {profile.responseTimeText && (
                    <span className="px-2.5 py-1 rounded-full bg-white border border-[#E5E5E5] text-[11px] font-mono font-bold text-[#737373]">
                      Responde {profile.responseTimeText}
                    </span>
                  )}
                </div>
              )}

              {/* Encabezado de Sección Catálogo */}
              <div className="w-full pb-3 flex items-center justify-between">
                <h2 className="text-[13px] font-bold text-[#111111] tracking-[0.5px]">
                  CATÁLOGO DE PUBLICACIONES
                </h2>

                <button
                  type="button"
                  onClick={() => router.push("/host/dashboard")}
                  className="px-2.5 py-1 rounded-[4px] border border-[#E5E5E5] bg-transparent hover:border-[#111111] text-[11px] font-mono font-bold text-[#111111] transition-colors cursor-pointer"
                >
                  + NUEVO
                </button>
              </div>

              {/* Grilla de Publicaciones 3 Columnas o Estado Vacío estilo TikTok */}
              {ownerProperties.length === 0 ? (
                <div className="w-full pt-12 pb-8 flex flex-col items-center text-center">
                  <h3 className="text-[18px] font-bold text-[#111111]">
                    Aún no hay publicaciones
                  </h3>
                  <p className="mt-1.5 text-[13px] text-[#737373]">
                    Las publicaciones de hospedaje que crees se mostrarán aquí
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {ownerProperties.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectProperty?.(item.id)}
                      className="relative aspect-[3/4] rounded-[8px] bg-[#F4F4F5] border border-[#E5E5E5] overflow-hidden text-left group cursor-pointer"
                    >
                      {/* Imagen de Portada o Placeholder */}
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-[#E4E4E7] flex items-center justify-center">
                          <span className="text-[20px] font-bold text-[#A1A1AA]">
                            {item.name.slice(0, 1).toUpperCase()}
                          </span>
                        </div>
                      )}

                      {/* Gradiente inferior */}
                      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/80" />

                      {/* Badge de Estado (Arriba Derecha) */}
                      {item.status === "pending" ? (
                        <div
                          title="Pendiente de aprobación"
                          className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#111111] border-[1.5px] border-white flex items-center justify-center"
                        >
                          <Clock className="w-[11px] h-[11px] text-[#F97316]" />
                        </div>
                      ) : item.isVerified && item.status === "approved" ? (
                        <div
                          title="Verificado"
                          className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#111111] border-[1.5px] border-white flex items-center justify-center"
                        >
                          <ShieldCheck className="w-[11px] h-[11px] text-white" />
                        </div>
                      ) : null}

                      {/* Contador de Leads WhatsApp (Abajo Izquierda) */}
                      <div className="absolute bottom-2 left-2 flex items-center gap-1">
                        <MessageCircle className="w-[13px] h-[13px] text-white" />
                        <span className="text-[11px] font-mono font-bold text-white">
                          {item.leads}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default UserProfile
