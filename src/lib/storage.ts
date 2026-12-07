  import { supabase } from './supabase'

  export const ALLOWED_PROPERTY_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

  /**
   * Comprime una imagen en el navegador a formato WEBP (máx. 1600px de ancho/alto)
   * para reducir el peso sin perder calidad visual antes de subirla a Supabase Storage.
   */
  async function compressImageToWebp(file: File, maxDimension = 1600, quality = 0.82): Promise<Blob> {
    if (typeof window === 'undefined' || !file.type.startsWith('image/')) {
      return file
    }

    return new Promise((resolve) => {
      const img = new Image()
      const objectUrl = URL.createObjectURL(file)

      img.onload = () => {
        URL.revokeObjectURL(objectUrl)
        let { width, height } = img

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width)
            width = maxDimension
          } else {
            width = Math.round((width * maxDimension) / height)
            height = maxDimension
          }
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')

        if (!ctx) {
          resolve(file)
          return
        }

        ctx.drawImage(img, 0, 0, width, height)
        canvas.toBlob(
          (blob) => {
            resolve(blob || file)
          },
          'image/webp',
          quality
        )
      }

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl)
        resolve(file)
      }

      img.src = objectUrl
    })
  }

  /**
   * Sube un arreglo de archivos de imagen al bucket público `properties`
   * y devuelve sus URLs públicas listas para enviarse en `image_urls`.
   */
  export async function uploadImagesToPropertiesBucket(
    files: File[],
    userId: string
  ): Promise<string[]> {
    if (!files || files.length === 0) return []

    const folderId = userId || 'anon_owner'
    const publicUrls: string[] = []

    for (const file of files) {
      const compressedBlob = await compressImageToWebp(file)
      const isWebp = compressedBlob.type === 'image/webp'
      const rawExt = file.name.split('.').pop()?.toLowerCase() || 'webp'
      const ext = isWebp
        ? 'webp'
        : ['webp', 'jpg', 'jpeg', 'png'].includes(rawExt)
        ? rawExt
        : 'webp'

      const randomUuid =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Math.random().toString(36).substring(2, 10)}_${Math.random().toString(36).substring(2, 8)}`

      const filePath = `${folderId}/${Date.now()}_${randomUuid}.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('properties')
        .upload(filePath, compressedBlob, {
          contentType: isWebp ? 'image/webp' : file.type,
          cacheControl: '3600',
          upsert: false,
        })

      if (uploadError) {
        throw new Error(`Fallo al subir "${file.name}" al bucket properties: ${uploadError.message}`)
      }

      const { data: urlData } = supabase.storage.from('properties').getPublicUrl(filePath)
      if (urlData?.publicUrl) {
        publicUrls.push(urlData.publicUrl)
      }
    }

    return publicUrls
  }

  export function extractPropertyImageUrls(property: any): string[] {
    if (!property) return []

    if (Array.isArray(property.image_urls) && property.image_urls.length > 0) {
      return property.image_urls
        .map((item: any) => (typeof item === 'string' ? item : item?.image_url || item?.url || ''))
        .filter((url: string): url is string => Boolean(url))
    }

    if (Array.isArray(property.images) && property.images.length > 0) {
      return property.images
        .map((item: any) => (typeof item === 'string' ? item : item?.image_url || item?.url || ''))
        .filter((url: string): url is string => Boolean(url))
    }

    return []
  }