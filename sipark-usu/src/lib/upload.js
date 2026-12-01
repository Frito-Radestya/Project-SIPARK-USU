import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { storage, isFirebaseConfigured } from '../config/firebase'

const MAX_FILE_SIZE = 3 * 1024 * 1024 // 3 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export function validateImageFile(file) {
  if (!file) return 'Pilih berkas terlebih dahulu.'
  if (!ALLOWED_TYPES.includes(file.type)) return 'Format berkas harus JPG, PNG, atau WEBP.'
  if (file.size > MAX_FILE_SIZE) return 'Ukuran berkas maksimal 3 MB.'
  return null
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// Kompresi ringan agar mode demo tidak melampaui kuota localStorage.
async function compressImage(file, maxWidth = 1200, quality = 0.72) {
  const dataUrl = await readAsDataUrl(file)
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      const scale = Math.min(1, maxWidth / image.width)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * scale)
      canvas.height = Math.round(image.height * scale)
      const context = canvas.getContext('2d')
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/jpeg', quality))
    }
    image.onerror = () => resolve(dataUrl)
    image.src = dataUrl
  })
}

export async function uploadImage(file, folder = 'reports') {
  const error = validateImageFile(file)
  if (error) throw new Error(error)

  if (!isFirebaseConfigured) {
    return compressImage(file)
  }

  const filename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
  const storageRef = ref(storage, `${folder}/${filename}`)
  await uploadBytes(storageRef, file, { contentType: file.type })
  return getDownloadURL(storageRef)
}

export { MAX_FILE_SIZE, ALLOWED_TYPES }
