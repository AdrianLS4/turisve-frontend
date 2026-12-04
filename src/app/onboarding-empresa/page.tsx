'use client'

import React, { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { validateInvitationToken, completeOwnerRegistration } from '@/services/api'
import {
  Building2,
  FileText,
  Phone,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Link as LinkIcon,
  ArrowLeft,
  Sparkles,
  Upload,
  FileCheck2,
  X,
} from 'lucide-react'

function OnboardingEmpresaForm() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const urlToken = searchParams.get('token') || ''

  const [invitationToken, setInvitationToken] = useState(urlToken)
  const [tokenValidated, setTokenValidated] = useState(false)
  const [invitedEmail, setInvitedEmail] = useState<string | null>(null)
  const [validatingToken, setValidatingToken] = useState(false)

  const [businessName, setBusinessName] = useState('')
  const [documentType, setDocumentType] = useState<'J' | 'V' | 'E' | 'G'>('J')
  const [documentNumber, setDocumentNumber] = useState('')
  const [whatsappOfficial, setWhatsappOfficial] = useState('')
  const [documentFileUrl, setDocumentFileUrl] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [useManualUrl, setUseManualUrl] = useState(false)
  const [savedPhoneHint, setSavedPhoneHint] = useState<string>('')

  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // 1. Verificar sesión activa de Supabase y detectar teléfono previo si existe
  useEffect(() => {
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      setIsAuthenticated(Boolean(session?.access_token))

      if (typeof window !== 'undefined') {
        const storedPhone =
          localStorage.getItem('mock_profile_phone') ||
          localStorage.getItem('user-phone') ||
          ''
        if (storedPhone.trim()) {
          setSavedPhoneHint(storedPhone.trim())
        }
      }
    }
    checkSession()
  }, [])

  // 2. Forma 1: Si viene ?token=... en la URL, validarlo automáticamente
  useEffect(() => {
    if (urlToken) {
      setInvitationToken(urlToken)
      handleValidateToken(urlToken)
    }
  }, [urlToken])

  const handleValidateToken = async (tokenToCheck: string) => {
    const cleanToken = tokenToCheck.trim()
    if (!cleanToken) {
      setErrorMsg('Por favor ingresa un código de invitación válido.')
      return
    }

    setValidatingToken(true)
    setErrorMsg(null)

    try {
      const res = await validateInvitationToken(cleanToken)
      setTokenValidated(true)
      setInvitedEmail(res?.email || null)
    } catch (err: any) {
      setTokenValidated(false)
      setInvitedEmail(null)
      const detail = err?.response?.data?.detail
      setErrorMsg(
        typeof detail === 'string'
          ? detail
          : 'El código de invitación no es válido o ya expiró.'
      )
    } finally {
      setValidatingToken(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setErrorMsg(null)

    if (!file) {
      setSelectedFile(null)
      return
    }

    const maxSizeBytes = 5 * 1024 * 1024 // 5 MB
    if (file.size > maxSizeBytes) {
      setErrorMsg('El archivo del RIF no debe superar los 5 MB.')
      e.target.value = ''
      return
    }

    setSelectedFile(file)
  }

  const uploadRifFileIfNeeded = async (file: File): Promise<string> => {
    const bucketName = process.env.NEXT_PUBLIC_RIF_BUCKET || 'documents'
    const ext = file.name.split('.').pop()?.toLowerCase() || 'pdf'
    const filePath = `rif/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      })

    if (uploadError) {
      throw uploadError
    }

    const { data: publicUrlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath)

    return publicUrlData?.publicUrl || ''
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)

    if (!invitationToken.trim()) {
      setErrorMsg('El código de invitación es obligatorio.')
      return
    }

    const cleanWhatsapp = whatsappOfficial.trim()
    if (cleanWhatsapp.length < 10) {
      setErrorMsg('El número de WhatsApp debe tener al menos 10 caracteres (ej. +584121234567).')
      return
    }

    if (!selectedFile && !documentFileUrl.trim()) {
      setErrorMsg('Adjunta el archivo del RIF (PDF o imagen) o ingresa un enlace válido.')
      return
    }

    const cleanDocNumber = documentNumber.replace(/[^a-zA-Z0-9]/g, '').trim()

    setSubmitting(true)

    try {
      let finalDocumentUrl = documentFileUrl.trim()

      if (selectedFile) {
        try {
          const uploadedUrl = await uploadRifFileIfNeeded(selectedFile)
          if (uploadedUrl) {
            finalDocumentUrl = uploadedUrl
            setDocumentFileUrl(uploadedUrl)
          }
        } catch (storageErr) {
          console.warn('No se pudo subir el archivo al bucket de Storage:', storageErr)
          if (!finalDocumentUrl) {
            setErrorMsg(
              'No se pudo subir el archivo automáticamente. Puedes pegar un enlace directo al documento RIF o verificar el bucket en Supabase.'
            )
            setUseManualUrl(true)
            setSubmitting(false)
            return
          }
        }
      }

      await completeOwnerRegistration({
        invitation_token: invitationToken.trim(),
        business_name: businessName.trim(),
        document_type: documentType,
        document_number: cleanDocNumber || documentNumber.trim(),
        whatsapp_official: cleanWhatsapp,
        document_file_url: finalDocumentUrl,
      })

      setSuccessMsg(
        '¡Felicidades! Tu cuenta ha sido ascendida a Posadero / Anfitrión. Redirigiendo a tu panel...'
      )

      setTimeout(() => {
        router.push('/host/dashboard')
      }, 2000)
    } catch (err: any) {
      console.error('Error al completar onboarding:', err)

      const serverDetail = err?.response?.data?.detail
      let errorMessage =
        'No se pudo completar el registro comercial. Verifica que hayas iniciado sesión con el correo invitado.'

      if (typeof serverDetail === 'string') {
        errorMessage = serverDetail
      } else if (Array.isArray(serverDetail)) {
        errorMessage = serverDetail
          .map((item: any) => `${item.loc?.join('.')}: ${item.msg}`)
          .join(', ')
      }

      setErrorMsg(errorMessage)
    } finally {
      setSubmitting(false)
    }
  }

  const tokenInputBorderClass =
    errorMsg && !tokenValidated
      ? 'border-rose-500/70 focus:border-rose-500'
      : tokenValidated
      ? 'border-emerald-500/60 focus:border-emerald-400'
      : 'border-neutral-800 focus:border-neutral-500'

  return (
    <div className="min-h-screen bg-neutral-950 text-white py-10 px-4 flex items-center justify-center">
      <div className="w-full max-w-xl bg-neutral-900 border border-neutral-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={() => router.push('/')}
          className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white mb-6 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al inicio
        </button>

        <div className="mb-6">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20 mb-3">
            Club Exclusivo de Anfitriones
          </span>
          <h1 className="text-2xl font-bold tracking-tight">
            Registro Comercial de Posada / Empresa
          </h1>
          <p className="text-sm text-neutral-400 mt-1">
            Completa los datos legales de tu alojamiento para activar tu panel de anfitrión en TurisVE.
          </p>
        </div>

        {isAuthenticated === false && (
          <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-sm text-amber-200">
            <p className="font-semibold mb-1">Aún no has iniciado sesión</p>
            <p className="text-xs text-amber-300/90 mb-3">
              Primero debes iniciar sesión con el correo al que fue enviada esta invitación para vincularla a tu cuenta.
            </p>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="px-4 py-2 rounded-lg bg-amber-500 text-neutral-950 font-semibold text-xs hover:bg-amber-400 cursor-pointer transition-colors"
            >
              Ir a Iniciar Sesión / Registrarme
            </button>
          </div>
        )}

        {invitedEmail && tokenValidated && (
          <div className="mb-5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2.5 text-sm text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>
              ¡Bienvenido! Este enlace está emitido para <strong>{invitedEmail}</strong>
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-sm text-red-300">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2.5 text-sm text-emerald-300">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Forma 2: Visible solo si el usuario entró manualmente sin ?token= en la URL */}
          {!urlToken && (
            <div className="p-4 rounded-xl bg-neutral-950/90 border border-neutral-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-medium text-neutral-300">
                  Código de invitación
                </label>
                {tokenValidated && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Validado
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <KeyRound className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={invitationToken}
                    onChange={(e) => {
                      setInvitationToken(e.target.value)
                      setTokenValidated(false)
                    }}
                    placeholder="Pega aquí tu código de invitación"
                    className={`w-full bg-neutral-900 border rounded-xl pl-10 pr-3 py-2 text-sm text-white placeholder:text-neutral-600 focus:outline-none transition-colors ${tokenInputBorderClass}`}
                  />
                </div>
                <button
                  type="button"
                  disabled={validatingToken || !invitationToken.trim()}
                  onClick={() => handleValidateToken(invitationToken)}
                  className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 text-xs font-medium text-white cursor-pointer transition-colors shrink-0"
                >
                  {validatingToken ? 'Validando...' : 'Validar'}
                </button>
              </div>
              <p className="text-[11px] text-neutral-500">
                TurisVE es un club exclusivo bajo invitación. Pega el código asignado a tu cuenta.
              </p>
            </div>
          )}

          {/* Bloque de datos comerciales */}
          <div className="p-4 rounded-xl bg-neutral-950/60 border border-neutral-800/80 space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                Nombre comercial de la posada o empresa
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Ej. Posada Náutica Los Canales"
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500 transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Tipo RIF / Doc
                </label>
                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value as any)}
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500 transition-colors"
                >
                  <option value="J">J (Jurídico)</option>
                  <option value="V">V (Venezolano)</option>
                  <option value="E">E (Extranjero)</option>
                  <option value="G">G (Gubernamental)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Número de RIF o Cédula
                </label>
                <div className="relative">
                  <FileText className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={documentNumber}
                    onChange={(e) => setDocumentNumber(e.target.value)}
                    placeholder="Ej. 123456789"
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500 transition-colors"
                  />
                </div>
                <p className="text-[11px] text-neutral-500 mt-1">
                  Solo números o caracteres alfanuméricos sin espacios.
                </p>
              </div>
            </div>
          </div>

          {/* Bloque de contacto y soporte documental */}
          <div className="p-4 rounded-xl bg-neutral-950/60 border border-neutral-800/80 space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="block text-xs font-medium text-neutral-300">
                  WhatsApp oficial de atención al turista
                </label>
                {savedPhoneHint && whatsappOfficial !== savedPhoneHint && (
                  <button
                    type="button"
                    onClick={() => setWhatsappOfficial(savedPhoneHint)}
                    className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    Usar {savedPhoneHint}
                  </button>
                )}
              </div>
              <div className="relative">
                <Phone className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={whatsappOfficial}
                  onChange={(e) => setWhatsappOfficial(e.target.value)}
                  placeholder="+584121234567"
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-medium text-neutral-300">
                  Documento RIF (PDF o imagen)
                </label>
                <button
                  type="button"
                  onClick={() => setUseManualUrl(!useManualUrl)}
                  className="text-[11px] text-neutral-400 hover:text-white underline cursor-pointer"
                >
                  {useManualUrl ? 'Subir archivo desde dispositivo' : 'Pegar enlace URL en su lugar'}
                </button>
              </div>

              {!useManualUrl ? (
                <div>
                  {!selectedFile ? (
                    <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border border-dashed border-neutral-700 hover:border-rose-500/70 bg-neutral-900/70 hover:bg-neutral-900 transition-colors cursor-pointer text-center">
                      <Upload className="w-5 h-5 text-rose-400" />
                      <div className="text-xs font-medium text-neutral-200">
                        Selecciona o arrastra tu documento RIF
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        PDF, JPG, PNG o WEBP · Máximo 5 MB
                      </div>
                      <input
                        type="file"
                        accept=".pdf,image/jpeg,image/png,image/webp"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  ) : (
                    <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileCheck2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-emerald-200 truncate">
                            {selectedFile.name}
                          </p>
                          <p className="text-[11px] text-emerald-300/80">
                            {(selectedFile.size / 1024).toFixed(1)} KB listo para enviar
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedFile(null)}
                        aria-label="Quitar archivo"
                        className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-neutral-800 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="relative">
                  <LinkIcon className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={documentFileUrl}
                    onChange={(e) => setDocumentFileUrl(e.target.value)}
                    placeholder="https://.../rif.pdf"
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500 transition-colors"
                  />
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || isAuthenticated === false}
            className="w-full mt-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-medium py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Registrando empresa...</span>
              </>
            ) : (
              <span>Completar registro de anfitrión</span>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}

export default function OnboardingEmpresaPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white">
          <Loader2 className="w-6 h-6 animate-spin text-rose-500" />
        </div>
      }
    >
      <OnboardingEmpresaForm />
    </Suspense>
  )
}