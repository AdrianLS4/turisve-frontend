import { supabase } from './supabase'

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MiB
const ALLOWED_IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp']
const ALLOWED_DOCUMENT_EXTS = ['pdf', 'jpg', 'jpeg', 'png', 'webp']

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://drnncsirxnfhbqvuhvdu.supabase.co'

function getSafeExtension(fileName: string): string {
  const parts = fileName.split('.')
  return parts.length > 1 ? parts.pop()!.toLowerCase().trim() : ''
}

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

/**
 * Sección 3.3.1 — Subida segura de foto de propiedad al bucket público `properties`.
 * - Requiere sesión activa (owner/admin). Sin fallback `anon_owner`.
 * - Ruta obligatoria: `${user.id}/${timestamp}_${uuid}.${ext}`
 * - Máximo 5 MiB; solo JPEG, PNG o WebP.
 */
export async function uploadPropertyImage(file: File): Promise<string> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    throw new Error('Debes iniciar sesión para subir fotografías.')
  }

  const ext = getSafeExtension(file.name)
  if (!ALLOWED_IMAGE_EXTS.includes(ext)) {
    throw new Error('Solo se permiten imágenes JPEG, PNG o WebP.')
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('La imagen supera el límite máximo de 5 MiB.')
  }

  const path = `${user.id}/${Date.now()}_${generateUuid()}.${ext}`

  const { error } = await supabase.storage.from('properties').upload(path, file, {
    upsert: false,
    contentType: file.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
  })

  if (error) {
    throw new Error(error.message || 'No se pudo subir la imagen a Supabase Storage.')
  }

  const { data } = supabase.storage.from('properties').getPublicUrl(path)
  return data.publicUrl
}

/**
 * Sección 5.5 — Subida segura de comprobante fiscal (RIF / Cédula) al bucket PRIVADO `business-documents`.
 * - Ruta obligatoria: `${user.id}/${uuid}.${ext}`
 * - Máximo 5 MiB; solo PDF, JPEG, PNG o WebP.
 * - NO usa `getPublicUrl()`; retorna la URL autenticada estable para enviar en `document_file_url`.
 */
export async function uploadBusinessDocument(file: File): Promise<string> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    throw new Error('Inicia sesión antes de subir el comprobante fiscal.')
  }

  const ext = getSafeExtension(file.name)
  if (!ALLOWED_DOCUMENT_EXTS.includes(ext)) {
    throw new Error('Solo se permiten archivos PDF, JPEG, PNG o WebP.')
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('El comprobante supera el límite máximo de 5 MiB.')
  }

  const filename = `${generateUuid()}.${ext}`
  const path = `${user.id}/${filename}`

  const { error } = await supabase.storage
    .from('business-documents')
    .upload(path, file, {
      upsert: false,
      contentType: file.type || (ext === 'pdf' ? 'application/pdf' : `image/${ext === 'jpg' ? 'jpeg' : ext}`),
    })

  if (error) {
    throw new Error(error.message || 'No se pudo subir el comprobante al almacenamiento privado.')
  }

  return `${SUPABASE_URL.replace(/\/+$/, '')}/storage/v1/object/authenticated/business-documents/${path}`
}
