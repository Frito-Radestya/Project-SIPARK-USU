import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db as firestore, isFirebaseConfigured } from '../config/firebase'
import { createDemoDatabase, COLLECTION_NAMES } from './demoData'

const STORAGE_KEY = 'sipark-usu-demo-db-v4'
const SETTINGS_ID = 'app'

export const dataMode = isFirebaseConfigured ? 'firebase' : 'demo'

function nowISO() {
  return new Date().toISOString()
}

function sortItems(items, options = {}) {
  const { orderBy = 'createdAt', direction = 'desc' } = options
  return [...items].sort((a, b) => {
    const left = a?.[orderBy] || ''
    const right = b?.[orderBy] || ''
    if (left === right) return 0
    const result = left > right ? 1 : -1
    return direction === 'asc' ? result : -result
  })
}

function readDemoDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // data rusak — buat ulang
  }
  const fresh = createDemoDatabase()
  writeDemoDb(fresh)
  return fresh
}

function writeDemoDb(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch (error) {
    console.warn('Gagal menyimpan data demo ke localStorage', error)
  }
}

function makeId(prefix = 'doc') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export async function listDocs(collectionName, options = {}) {
  if (!isFirebaseConfigured) {
    const data = readDemoDb()
    let items = data[collectionName] || []
    if (typeof options.filter === 'function') items = items.filter(options.filter)
    return sortItems(items, options)
  }

  const constraints = []
  if (options.where?.field && options.where.value !== undefined && options.where.value !== null) {
    constraints.push(where(options.where.field, '==', options.where.value))
  }
  const snapshot = await getDocs(
    constraints.length
      ? query(collection(firestore, collectionName), ...constraints)
      : collection(firestore, collectionName),
  )
  let items = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
  if (typeof options.filter === 'function') items = items.filter(options.filter)
  return sortItems(items, options)
}

export async function getDocById(collectionName, id) {
  if (!id) return null
  if (!isFirebaseConfigured) {
    const data = readDemoDb()
    return (data[collectionName] || []).find((item) => item.id === id) || null
  }
  const snapshot = await getDoc(doc(firestore, collectionName, id))
  return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null
}

export async function createDoc(collectionName, payload) {
  const timestamp = nowISO()
  const data = {
    ...payload,
    createdAt: payload.createdAt || timestamp,
    updatedAt: payload.updatedAt || timestamp,
  }

  if (!isFirebaseConfigured) {
    const database = readDemoDb()
    const item = { ...data, id: payload.id || makeId(collectionName) }
    database[collectionName] = [...(database[collectionName] || []), item]
    writeDemoDb(database)
    return item
  }

  const clean = { ...data }
  delete clean.id
  const ref = await addDoc(collection(firestore, collectionName), clean)
  return { ...clean, id: ref.id }
}

export async function updateDocById(collectionName, id, patch) {
  const data = { ...patch, updatedAt: nowISO() }

  if (!isFirebaseConfigured) {
    const database = readDemoDb()
    let updated = null
    database[collectionName] = (database[collectionName] || []).map((item) => {
      if (item.id !== id) return item
      updated = { ...item, ...data }
      return updated
    })
    writeDemoDb(database)
    return updated
  }

  const clean = { ...data }
  delete clean.id
  await updateDoc(doc(firestore, collectionName, id), clean)
  return { id, ...clean }
}

export async function deleteDocById(collectionName, id) {
  if (!isFirebaseConfigured) {
    const database = readDemoDb()
    database[collectionName] = (database[collectionName] || []).filter((item) => item.id !== id)
    writeDemoDb(database)
    return true
  }
  await deleteDoc(doc(firestore, collectionName, id))
  return true
}

export async function getSettings() {
  if (!isFirebaseConfigured) {
    return readDemoDb().settings
  }
  const snapshot = await getDoc(doc(firestore, 'settings', SETTINGS_ID))
  return snapshot.exists() ? snapshot.data() : null
}

export async function saveSettings(patch) {
  const data = { ...patch, updatedAt: nowISO() }
  if (!isFirebaseConfigured) {
    const database = readDemoDb()
    database.settings = { ...database.settings, ...data }
    writeDemoDb(database)
    return database.settings
  }
  await setDoc(doc(firestore, 'settings', SETTINGS_ID), data, { merge: true })
  return data
}

export async function resetDemoData() {
  localStorage.removeItem(STORAGE_KEY)
  return readDemoDb()
}

export async function seedFirestore(onProgress) {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase belum dikonfigurasi. Isi file .env terlebih dahulu.')
  }
  const database = createDemoDatabase()
  for (const collectionName of COLLECTION_NAMES) {
    if (collectionName === 'settings') continue
    const items = database[collectionName] || []
    for (const item of items) {
      const { id, ...rest } = item
      try {
        await setDoc(doc(firestore, collectionName, id), rest)
      } catch (error) {
        const denied = error?.code === 'permission-denied'
        if (denied && collectionName === 'notifications') {
          // Notifikasi hanya boleh diubah pemiliknya; admin dapat menghapus lalu membuat ulang.
          await deleteDoc(doc(firestore, collectionName, id)).catch(() => {})
          await setDoc(doc(firestore, collectionName, id), rest)
        } else if (denied && collectionName === 'activity_logs') {
          // Activity log bersifat immutable; dokumen lama dilewati.
        } else {
          throw error
        }
      }
    }
    onProgress?.(collectionName, items.length)
  }
  await setDoc(doc(firestore, 'settings', SETTINGS_ID), database.settings)
  onProgress?.('settings', 1)
  return true
}

export async function logActivity({ actor, action, entityType, entityId, metadata = {} }) {
  try {
    await createDoc('activity_logs', {
      actorId: actor?.id || 'system',
      actorName: actor?.fullName || 'Sistem',
      actorRole: actor?.role || 'system',
      action,
      entityType,
      entityId,
      metadata,
    })
  } catch (error) {
    console.warn('Gagal mencatat activity log', error)
  }
}

export async function notifyUser({ userId, title, message, type = 'system', targetType, targetId }) {
  try {
    return await createDoc('notifications', {
      userId,
      title,
      message,
      type,
      targetType: targetType || null,
      targetId: targetId || null,
      readAt: null,
    })
  } catch (error) {
    console.warn('Gagal membuat notifikasi', error)
    return null
  }
}
