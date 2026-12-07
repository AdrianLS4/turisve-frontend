'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import {
  uploadImagesToPropertiesBucket,
  ALLOWED_PROPERTY_IMAGE_TYPES,
  extractPropertyImageUrls,
} from '@/lib/storage'
import PropertyCard from '@/components/host/PropertyCard'
import {
  getMyProfile,
  getMyProperties,
  createProperty,
  updateProperty,
  deleteProperty,
} from '@/services/api'
import {
  ArrowLeft,
  Building2,
  MapPin,
  DollarSign,
  Users,
  Bed,
  Bath,
  Phone,
  Image as ImageIcon,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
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

export default function HostDashboardPage() {
  const router = useRouter()
  const selectedFilesRef = useRef<{ file: File; previewUrl: string }[]>([])

  const [loadingPanel, setLoadingPanel] = useState(true)
  const [isOwner, setIsOwner] = useState<boolean>(false)
  const [profileEmail, setProfileEmail] = useState<string>('')
  const [currentUserId, setCurrentUserId] = useState<string>('')
  const [myProperties, setMyProperties] = useState<any[]>([])

  // Vista activa dentro del panel
  const [activeSection, setActiveSection] = useState<'create' | 'list'>('create')

  // ID de propiedad en edición (null = modo crear nueva)
  const [editingPropertyId, setEditingPropertyId] = useState<string | number | null>(null)
  const [editingStatus, setEditingStatus] = useState<string>('pending')
  const [busyPropertyId, setBusyPropertyId] = useState<string | number | null>(null)

  // Campos principales alineados a POST /properties/ y PATCH /properties/{id}
  const [name, setName] = useState('')
  const [category, setCategory] = useState('posada')
  const [description, setDescription] = useState('')
  const [whatsappNumber, setWhatsappNumber] = useState('')

  // Ubicación obligatoria
  const [stateName, setStateName] = useState('Miranda')
  const [municipality, setMunicipality] = useState('')
  const [formattedAddress, setFormattedAddress] = useState('')
  const [latitude, setLatitude] = useState('10.4806')
  const [longitude, setLongitude] = useState('-66.9036')

  // pricing
  const [pricePerNight, setPricePerNight] = useState('65')
  const [currency, setCurrency] = useState('USD')

  // capacities
  const [capacities, setCapacities] = useState({
    max_guests: 4,
    bedrooms_count: 2,
    beds_count: 2,
    baths_count: 1,
  })

  // amenities
  const [amenities, setAmenities] = useState({
    wifi: true,
    air_conditioning: true,
    kitchen: true,
    parking: true,
    hot_water: true,
    power_generator: false,
    water_tank: true,
    swimming_pool: false,
  })

  // policies
  const [policies, setPolicies] = useState({
    min_nights: 2,
    no_parties: true,
    no_smoking: true,
    pet_friendly: false,
  })

  // Archivos locales (1 a 10) + URLs manuales/existentes para image_urls
  const [selectedFiles, setSelectedFiles] = useState<{ file: File; previewUrl: string }[]>([])
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [manualImageUrls, setManualImageUrls] = useState<string[]>([])

  // Estados de envío y feedback
  const [uploadingImages, setUploadingImages] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [previewPayload, setPreviewPayload] = useState<any | null>(null)

  useEffect(() => {
    selectedFilesRef.current = selectedFiles
  }, [selectedFiles])

  useEffect(() => {
    return () => {
      selectedFilesRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
      })
    }
  }, [])

  useEffect(() => {
    let isMounted = true

    const loadHostData = async () => {
      setLoadingPanel(true)
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (session?.access_token && typeof window !== 'undefined') {
          localStorage.setItem('sb-access-token', session.access_token)
        }

        const sessionUserId = session?.user?.id || ''
        if (isMounted && sessionUserId) {
          setCurrentUserId(sessionUserId)
        }

        const profile = await getMyProfile()
        if (!isMounted) return

        const ownerFlag = Boolean(
          profile?.role === 'owner' || profile?.role === 'admin' || profile?.is_owner
        )
        setIsOwner(ownerFlag)
        setProfileEmail(
          profile?.email || session?.user?.email || localStorage.getItem('user-email') || ''
        )
        if (profile?.id && !sessionUserId) {
          setCurrentUserId(String(profile.id))
        }

        if (profile?.business_profile?.whatsapp_official) {
          setWhatsappNumber(profile.business_profile.whatsapp_official)
        } else if (profile?.phone) {
          setWhatsappNumber(profile.phone)
        }

        const propsList = await getMyProperties()
        if (isMounted) {
          setMyProperties(Array.isArray(propsList) ? propsList : [])
        }
      } catch (err) {
        if (isMounted) {
          setIsOwner(false)
          setProfileEmail(
            typeof window !== 'undefined' ? localStorage.getItem('user-email') || '' : ''
          )
        }
      } finally {
        if (isMounted) setLoadingPanel(false)
      }
    }

    loadHostData()
    return () => {
      isMounted = false
    }
  }, [])

  const resetFormToCreateMode = () => {
    selectedFiles.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
    })
    setEditingPropertyId(null)
    setEditingStatus('pending')
    setName('')
    setCategory('posada')
    setDescription('')
    setStateName('Miranda')
    setMunicipality('')
    setFormattedAddress('')
    setLatitude('10.4806')
    setLongitude('-66.9036')
    setPricePerNight('65')
    setCurrency('USD')
    setCapacities({
      max_guests: 4,
      bedrooms_count: 2,
      beds_count: 2,
      baths_count: 1,
    })
    setAmenities({
      wifi: true,
      air_conditioning: true,
      kitchen: true,
      parking: true,
      hot_water: true,
      power_generator: false,
      water_tank: true,
      swimming_pool: false,
    })
    setPolicies({
      min_nights: 2,
      no_parties: true,
      no_smoking: true,
      pet_friendly: false,
    })
    setSelectedFiles([])
    setManualImageUrls([])
    setImageUrlInput('')
  }

  const handleStartEditProperty = (prop: any) => {
    setErrorMsg(null)
    setSuccessMsg(null)
    selectedFiles.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
    })
    setSelectedFiles([])

    const propId = prop?.id ?? prop?.property_id ?? null
    setEditingPropertyId(propId)
    setEditingStatus(prop?.status || 'pending')
    setName(prop?.name || prop?.title || '')
    setCategory(prop?.category || 'posada')
    setDescription(prop?.description || '')
    setWhatsappNumber(prop?.whatsapp_number || whatsappNumber || '')
    setStateName(prop?.state || 'Miranda')
    setMunicipality(prop?.municipality || '')
    setFormattedAddress(prop?.formatted_address || prop?.location?.full_address || '')
    setLatitude(String(prop?.latitude ?? 10.4806))
    setLongitude(String(prop?.longitude ?? -66.9036))
    setPricePerNight(String(prop?.pricing?.price_per_night ?? prop?.price_per_night ?? 65))
    setCurrency(prop?.pricing?.currency || 'USD')
    setCapacities({
      max_guests: Number(prop?.capacities?.max_guests ?? 4),
      bedrooms_count: Number(prop?.capacities?.bedrooms_count ?? 2),
      beds_count: Number(prop?.capacities?.beds_count ?? 2),
      baths_count: Number(prop?.capacities?.baths_count ?? 1),
    })
    setAmenities({
      wifi: Boolean(prop?.amenities?.wifi ?? true),
      air_conditioning: Boolean(prop?.amenities?.air_conditioning ?? true),
      kitchen: Boolean(prop?.amenities?.kitchen ?? true),
      parking: Boolean(prop?.amenities?.parking ?? true),
      hot_water: Boolean(prop?.amenities?.hot_water ?? true),
      power_generator: Boolean(prop?.amenities?.power_generator ?? false),
      water_tank: Boolean(prop?.amenities?.water_tank ?? true),
      swimming_pool: Boolean(prop?.amenities?.swimming_pool ?? false),
    })
    setPolicies({
      min_nights: Number(prop?.policies?.min_nights ?? 2),
      no_parties: Boolean(prop?.policies?.no_parties ?? true),
      no_smoking: Boolean(prop?.policies?.no_smoking ?? true),
      pet_friendly: Boolean(prop?.policies?.pet_friendly ?? false),
    })
    setManualImageUrls(extractPropertyImageUrls(prop))
    setActiveSection('create')
  }

  const handleTogglePauseProperty = async (prop: any) => {
    const propId = prop?.id ?? prop?.property_id
    if (!propId) return

    const currentStatus = prop?.status || 'pending'
    const nextStatus = currentStatus === 'paused' ? 'pending' : 'paused'

    setErrorMsg(null)
    setSuccessMsg(null)
    setBusyPropertyId(propId)

    try {
      const updated = await updateProperty(propId, { status: nextStatus })
      setMyProperties((prev) =>
        prev.map((item) =>
          (item?.id ?? item?.property_id) === propId
            ? { ...item, ...(updated || {}), status: updated?.status || nextStatus }
            : item
        )
      )
      setSuccessMsg(
        nextStatus === 'paused'
          ? `Alojamiento "${prop?.name || 'Propiedad'}" marcado como pausado.`
          : `Alojamiento "${prop?.name || 'Propiedad'}" reactivado para revisión.`
      )
    } catch (err: any) {
      const statusCode = err?.response?.status
      if (statusCode === 404 || statusCode === 405) {
        setErrorMsg(
          'El backend aún no expone PATCH /properties/{id} en Render. Pídele a tu programador que habilite la ruta de actualización.'
        )
      } else {
        setErrorMsg(
          err?.response?.data?.detail ||
            err?.message ||
            'No se pudo cambiar el estado de la propiedad.'
        )
      }
    } finally {
      setBusyPropertyId(null)
    }
  }

  const handleDeleteProperty = async (prop: any) => {
    const propId = prop?.id ?? prop?.property_id
    if (!propId) return

    const confirmed =
      typeof window !== 'undefined'
        ? window.confirm(
            `¿Seguro que deseas eliminar "${prop?.name || 'este alojamiento'}"? Esta acción no se puede deshacer.`
          )
        : true

    if (!confirmed) return

    setErrorMsg(null)
    setSuccessMsg(null)
    setBusyPropertyId(propId)

    try {
      await deleteProperty(propId)
      setMyProperties((prev) => prev.filter((item) => (item?.id ?? item?.property_id) !== propId))
      if (editingPropertyId === propId) {
        resetFormToCreateMode()
      }
      setSuccessMsg(`Alojamiento "${prop?.name || 'Propiedad'}" eliminado correctamente.`)
    } catch (err: any) {
      const statusCode = err?.response?.status
      if (statusCode === 404 || statusCode === 405) {
        setErrorMsg(
          'El backend aún no expone DELETE /properties/{id} en Render. Pídele a tu programador que habilite la ruta de eliminación.'
        )
      } else {
        setErrorMsg(
          err?.response?.data?.detail || err?.message || 'No se pudo eliminar la propiedad.'
        )
      }
    } finally {
      setBusyPropertyId(null)
    }
  }

  const toggleAmenity = (key: keyof typeof amenities) => {
    setAmenities((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || [])
    if (incoming.length === 0) return

    setErrorMsg(null)

    const validFiles = incoming.filter((file) => {
      if (!ALLOWED_PROPERTY_IMAGE_TYPES.includes(file.type)) {
        setErrorMsg('Solo se admiten imágenes en formato JPG, PNG o WEBP.')
        return false
      }
      return true
    })

    const totalAfterAdd = selectedFiles.length + manualImageUrls.length + validFiles.length
    if (totalAfterAdd > 10) {
      setErrorMsg('El límite máximo es de 10 fotografías por propiedad.')
      e.target.value = ''
      return
    }

    const mapped = validFiles.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }))

    setSelectedFiles((prev) => [...prev, ...mapped])
    e.target.value = ''
  }

  const handleRemoveSelectedFile = (index: number) => {
    setSelectedFiles((prev) => {
      const target = prev[index]
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((_, idx) => idx !== index)
    })
  }

  const handleAddImageUrl = () => {
    const clean = imageUrlInput.trim()
    if (!clean) return

    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      setErrorMsg('Cada URL debe comenzar por http:// o https://')
      return
    }

    if (selectedFiles.length + manualImageUrls.length >= 10) {
      setErrorMsg('El límite máximo es de 10 fotografías por propiedad.')
      return
    }

    setErrorMsg(null)
    setManualImageUrls((prev) => [...prev, clean])
    setImageUrlInput('')
  }

  const handleRemoveManualUrl = (index: number) => {
    setManualImageUrls((prev) => prev.filter((_, idx) => idx !== index))
  }

  const fillDemoData = () => {
    setErrorMsg(null)
    setSuccessMsg(null)
    setName('Posada TurisVE Morrocoy')
    setCategory('posada')
    setDescription(
      'Hermosa posada familiar ubicada cerca de los cayos principales, equipada con planta eléctrica, tanque de agua y aire acondicionado.'
    )
    setWhatsappNumber(whatsappNumber || '+584121234567')
    setStateName('Falcón')
    setMunicipality('Silva')
    setFormattedAddress('Avenida Libertador, Sector El Faro, Tucacas, Falcón')
    setLatitude('10.7954')
    setLongitude('-68.3189')
    setPricePerNight('85')
    setCurrency('USD')
    setCapacities({
      max_guests: 4,
      bedrooms_count: 2,
      beds_count: 2,
      baths_count: 2,
    })
    setAmenities({
      wifi: true,
      air_conditioning: true,
      kitchen: true,
      parking: true,
      hot_water: true,
      power_generator: true,
      water_tank: true,
      swimming_pool: true,
    })
    setPolicies({
      min_nights: 2,
      no_parties: true,
      no_smoking: true,
      pet_friendly: true,
    })
    setManualImageUrls([])
  }

  const buildPropertyPayload = (resolvedImageUrls: string[]) => {
    const parsedPrice = Number(pricePerNight) || 0
    const parsedLat = Number(latitude)
    const parsedLng = Number(longitude)

    return {
      name: name.trim(),
      category,
      state: stateName,
      municipality: municipality.trim(),
      pricing: {
        price_per_night: parsedPrice,
        currency,
      },
      amenities,
      capacities: {
        max_guests: Number(capacities.max_guests),
        bedrooms_count: Number(capacities.bedrooms_count),
        beds_count: Number(capacities.beds_count),
        baths_count: Number(capacities.baths_count),
      },
      policies,
      whatsapp_number: whatsappNumber.trim(),
      description: description.trim(),
      image_urls: resolvedImageUrls,
      latitude: Number.isNaN(parsedLat) ? 10.4806 : parsedLat,
      longitude: Number.isNaN(parsedLng) ? -66.9036 : parsedLng,
      formatted_address: formattedAddress.trim(),
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)

    if (!name.trim() || !municipality.trim() || !formattedAddress.trim() || !whatsappNumber.trim()) {
      setErrorMsg(
        'Completa el nombre de la propiedad, municipio, dirección formateada y número de WhatsApp.'
      )
      return
    }

    if (Number.isNaN(Number(latitude)) || Number.isNaN(Number(longitude))) {
      setErrorMsg('Las coordenadas GPS (latitud y longitud) deben ser numéricas.')
      return
    }

    if (Number(pricePerNight) <= 0) {
      setErrorMsg('La tarifa por noche debe ser mayor a 0.')
      return
    }

    const totalImages = selectedFiles.length + manualImageUrls.length
    if (totalImages < 1) {
      setErrorMsg('Debes seleccionar al menos 1 fotografía o agregar 1 URL de imagen.')
      return
    }
    if (totalImages > 10) {
      setErrorMsg('El límite máximo es de 10 fotografías por propiedad.')
      return
    }

    if (!isOwner) {
      const previewUrls = [
        ...manualImageUrls,
        ...selectedFiles.map(
          (item) =>
            `https://drnncsirxnfhbqvuhvdu.supabase.co/storage/v1/object/public/properties/${
              currentUserId || 'preview_user'
            }/${item.file.name}`
        ),
      ]
      const payload = buildPropertyPayload(previewUrls)
      setPreviewPayload(payload)

      const mockItem = {
        ...payload,
        id: editingPropertyId || `preview_${Date.now()}`,
        status: editingPropertyId ? editingStatus : 'pending',
        created_at: new Date().toISOString(),
      }
      setMyProperties((prev) =>
        editingPropertyId
          ? prev.map((item) =>
              (item?.id ?? item?.property_id) === editingPropertyId ? mockItem : item
            )
          : [mockItem, ...prev]
      )
      setSuccessMsg(
        'Vista previa generada con el esquema de propiedades. Al iniciar sesión con la cuenta owner/admin, se subirán los archivos al bucket "properties" y se enviará a FastAPI.'
      )
      return
    }

    setUploadingImages(true)
    setSubmitting(true)

    try {
      const filesToUpload = selectedFiles.map((item) => item.file)
      const uploadedUrls = await uploadImagesToPropertiesBucket(filesToUpload, currentUserId)
      setUploadingImages(false)

      const finalImageUrls = [...manualImageUrls, ...uploadedUrls]
      const payload = buildPropertyPayload(finalImageUrls)
      setPreviewPayload(payload)

      if (editingPropertyId) {
        const updated = await updateProperty(editingPropertyId, payload)
        setMyProperties((prev) =>
          prev.map((item) =>
            (item?.id ?? item?.property_id) === editingPropertyId
              ? { ...item, ...(updated || payload), id: item?.id ?? editingPropertyId }
              : item
          )
        )
        setSuccessMsg('¡Propiedad actualizada exitosamente!')
        resetFormToCreateMode()
        setActiveSection('list')
      } else {
        const created = await createProperty(payload)
        setSuccessMsg(
          '¡Propiedad registrada exitosamente! Nace en estado "pending" y calcula su score inicial automáticamente.'
        )
        setMyProperties((prev) => [created || { ...payload, status: 'pending' }, ...prev])
        resetFormToCreateMode()
        setActiveSection('list')
      }
    } catch (err: any) {
      const statusCode = err?.response?.status
      if (editingPropertyId && (statusCode === 404 || statusCode === 405)) {
        setErrorMsg(
          'El backend aún no expone PATCH /properties/{id} en Render. Pídele a tu programador que implemente la ruta de edición.'
        )
      } else {
        const detail = err?.response?.data?.detail
        const message =
          typeof detail === 'string'
            ? detail
            : Array.isArray(detail)
            ? detail.map((d: any) => `${d.loc?.join('.')}: ${d.msg}`).join(', ')
            : err?.message || 'No se pudo completar la operación de la propiedad.'
        setErrorMsg(message)
      }
    } finally {
      setUploadingImages(false)
      setSubmitting(false)
    }
  }

  if (loadingPanel) {
    return (
      <div className="min-h-screen bg-neutral-950 text-white flex items-center justify-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-rose-500" />
        <span className="text-sm text-neutral-300">Cargando panel de anfitrión...</span>
      </div>
    )
  }

  const totalPhotosCount = selectedFiles.length + manualImageUrls.length
  const isEditing = editingPropertyId !== null

  return (
    <div className="min-h-screen bg-neutral-950 text-white py-8 px-4">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Barra superior */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-5">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al inicio
            </button>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Building2 className="w-6 h-6 text-rose-500" />
              Panel de Anfitrión TurisVE
            </h1>
            <p className="text-xs text-neutral-400">
              Sesión actual: <span className="text-neutral-200">{profileEmail || 'Invitado'}</span> ·{' '}
              {isOwner ? (
                <span className="text-emerald-400 font-semibold">Rol Anfitrión / Admin Activo</span>
              ) : (
                <span className="text-amber-400 font-semibold">
                  Modo Diseño / Previsualización (sin rol owner activo aún)
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (isEditing) resetFormToCreateMode()
                setActiveSection('create')
              }}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                activeSection === 'create'
                  ? 'bg-rose-600 text-white'
                  : 'bg-neutral-900 text-neutral-300 border border-neutral-800 hover:bg-neutral-800'
              }`}
            >
              + Nuevo Alojamiento
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('list')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                activeSection === 'list'
                  ? 'bg-rose-600 text-white'
                  : 'bg-neutral-900 text-neutral-300 border border-neutral-800 hover:bg-neutral-800'
              }`}
            >
              Mis Alojamientos ({myProperties.length})
            </button>
          </div>
        </div>

        {!isOwner && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-amber-100">
                Cuenta sin rol owner activo en este momento
              </p>
              <p className="text-amber-300/90 mt-0.5">
                Puedes probar el formulario y revisar el JSON de <code>POST /properties/</code>. Cuando tengas activa la sesión con rol <code>owner</code>, se subirán los archivos al bucket <code>properties</code> y se enviarán a FastAPI.
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push('/onboarding-empresa')}
              className="px-3.5 py-2 rounded-xl bg-amber-500 text-neutral-950 font-semibold hover:bg-amber-400 shrink-0 cursor-pointer"
            >
              Ir a Canjear Token
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {activeSection === 'create' ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
              <div>
                <h2 className="text-sm font-bold text-white">
                  {isEditing ? `Editando Alojamiento #${editingPropertyId}` : 'Registrar Nuevo Alojamiento'}
                </h2>
                <p className="text-xs text-neutral-400">
                  {isEditing
                    ? 'Modifica los datos, comodidades o fotografías del alojamiento y guarda los cambios.'
                    : 'Nace en estado pending · Sube de 1 a 10 fotos al bucket properties (5+ fotos suman +10 pts).'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isEditing && (
                  <button
                    type="button"
                    onClick={resetFormToCreateMode}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancelar edición
                  </button>
                )}
                <button
                  type="button"
                  onClick={fillDemoData}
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
                    Nombre de la propiedad (name) *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Posada TurisVE Morrocoy"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Categoría (category) *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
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
                  Descripción (description) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe la propiedad, servicios y ubicación..."
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="max-w-md">
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  WhatsApp oficial (whatsapp_number) *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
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
                    Estado (state) *
                  </label>
                  <select
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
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
                    Municipio (municipality) *
                  </label>
                  <input
                    type="text"
                    required
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    placeholder="Ej. Silva"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Dirección formateada (formatted_address) *
                </label>
                <input
                  type="text"
                  required
                  value={formattedAddress}
                  onChange={(e) => setFormattedAddress(e.target.value)}
                  placeholder="Ej. Avenida Libertador, Sector El Faro, Tucacas, Falcón"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Latitud (latitude) *
                  </label>
                  <input
                    type="text"
                    required
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2 text-sm text-white font-mono focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Longitud (longitude) *
                  </label>
                  <input
                    type="text"
                    required
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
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
                    Precio por noche (price_per_night) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    required
                    value={pricePerNight}
                    onChange={(e) => setPricePerNight(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Moneda (currency)
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Mínimo de noches (min_nights)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={policies.min_nights}
                    onChange={(e) =>
                      setPolicies({ ...policies, min_nights: Math.max(1, Number(e.target.value)) })
                    }
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800">
                  <label className="flex items-center gap-1.5 text-[11px] text-neutral-400 mb-1">
                    <Users className="w-3.5 h-3.5 text-rose-400" />
                    max_guests
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={capacities.max_guests}
                    onChange={(e) =>
                      setCapacities({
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
                    bedrooms_count
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={capacities.bedrooms_count}
                    onChange={(e) =>
                      setCapacities({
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
                    beds_count
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={capacities.beds_count}
                    onChange={(e) =>
                      setCapacities({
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
                    baths_count
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={capacities.baths_count}
                    onChange={(e) =>
                      setCapacities({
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
                {[
                  { key: 'wifi', label: 'wifi', icon: Wifi },
                  { key: 'air_conditioning', label: 'air_conditioning', icon: Wind },
                  { key: 'kitchen', label: 'kitchen', icon: Utensils },
                  { key: 'parking', label: 'parking', icon: Car },
                  { key: 'hot_water', label: 'hot_water', icon: Flame },
                  { key: 'power_generator', label: 'power_generator', icon: Zap },
                  { key: 'water_tank', label: 'water_tank', icon: Droplet },
                  { key: 'swimming_pool', label: 'swimming_pool', icon: Waves },
                ].map(({ key, label, icon: Icon }) => {
                  const active = amenities[key as keyof typeof amenities]
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleAmenity(key as keyof typeof amenities)}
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
                  <span className="text-neutral-300">no_parties</span>
                  <input
                    type="checkbox"
                    checked={policies.no_parties}
                    onChange={(e) => setPolicies({ ...policies, no_parties: e.target.checked })}
                    className="accent-rose-600"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl bg-neutral-950 border border-neutral-800 cursor-pointer">
                  <span className="text-neutral-300">no_smoking</span>
                  <input
                    type="checkbox"
                    checked={policies.no_smoking}
                    onChange={(e) => setPolicies({ ...policies, no_smoking: e.target.checked })}
                    className="accent-rose-600"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl bg-neutral-950 border border-neutral-800 cursor-pointer">
                  <span className="text-neutral-300">pet_friendly</span>
                  <input
                    type="checkbox"
                    checked={policies.pet_friendly}
                    onChange={(e) => setPolicies({ ...policies, pet_friendly: e.target.checked })}
                    className="accent-rose-600"
                  />
                </label>
              </div>
            </div>

            {/* 5. Subida Directa a Supabase Storage (Bucket: properties) -> image_urls */}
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
                  onChange={handleFilesSelected}
                  className="hidden"
                />
              </label>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="Opcional: agregar URL https://... directamente a image_urls"
                  className="flex-1 bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-neutral-600 focus:outline-none focus:border-rose-500"
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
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
                        onClick={() => handleRemoveSelectedFile(idx)}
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
                        onClick={() => handleRemoveManualUrl(idx)}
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
                    : 'Subir Fotos y Publicar Alojamiento (POST /properties/)'}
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
                  Ver JSON generado para POST /properties/
                </summary>
                <pre className="mt-3 p-3 rounded-xl bg-neutral-950 overflow-x-auto text-[11px] text-emerald-300">
                  {JSON.stringify(previewPayload, null, 2)}
                </pre>
              </details>
            )}
          </form>
        ) : (
          /* Listado modular de propiedades del anfitrión (GET /properties/me) */
          <div className="space-y-4">
            {myProperties.length === 0 ? (
              <div className="p-10 text-center bg-neutral-900 border border-neutral-800 rounded-2xl space-y-2">
                <Building2 className="w-8 h-8 text-neutral-500 mx-auto" />
                <p className="text-sm font-semibold text-white">
                  Aún no tienes alojamientos registrados
                </p>
                <p className="text-xs text-neutral-400">
                  Crea tu primer alojamiento desde la pestaña "+ Nuevo Alojamiento".
                </p>
              </div>
            ) : (
              myProperties.map((item: any, idx: number) => {
                const propId = item?.id ?? item?.property_id ?? idx
                const isBusy = busyPropertyId === (item?.id ?? item?.property_id)

                return (
                  <PropertyCard
                    key={propId}
                    property={item}
                    isBusy={isBusy}
                    onEdit={handleStartEditProperty}
                    onTogglePause={handleTogglePauseProperty}
                    onDelete={handleDeleteProperty}
                  />
                )
              })
            )}
          </div>
        )}
      </div>
    </div>
  )
}
