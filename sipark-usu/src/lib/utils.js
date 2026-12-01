import { PARKING_STATUS } from './constants'

export function cn(...classes) {
  return classes.filter(Boolean).join(' ')
}

export function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  return new Intl.NumberFormat('id-ID').format(Number(value))
}

export function formatDate(value, options = {}) {
  if (!value) return 'Belum tersedia'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return 'Belum tersedia'
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
    ...options,
  }).format(date)
}

export function formatDateTime(value) {
  if (!value) return 'Belum tersedia'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Belum tersedia'
  return `${formatDate(date, { day: 'numeric', month: 'short', year: 'numeric' })} • ${formatTime(date)}`
}

export function formatTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return `${new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(date)} WIB`
}

export function formatDateInput(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function timeAgo(value) {
  if (!value) return 'Belum tersedia'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Belum tersedia'
  const diff = Date.now() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'Baru saja'
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} hari lalu`
  return formatDate(date)
}

export function isStale(value, maxHours = 6) {
  if (!value) return true
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return true
  return Date.now() - date.getTime() > maxHours * 3600 * 1000
}

export function occupancyPercent(location) {
  if (!location || !location.capacity) return 0
  return Math.round((Number(location.occupiedCount || 0) / Number(location.capacity)) * 100)
}

export function remainingSlots(location) {
  if (!location) return 0
  return Math.max(0, Number(location.capacity || 0) - Number(location.occupiedCount || 0))
}

export function overCapacity(location) {
  return Number(location?.occupiedCount || 0) > Number(location?.capacity || 0)
}

export function getParkingStatus(location) {
  if (!location) return PARKING_STATUS.tutup
  if (location.operationalStatus === 'tutup' || location.operationalStatus === 'nonaktif') {
    return PARKING_STATUS.tutup
  }
  const percent = occupancyPercent(location)
  if (percent >= 100) return PARKING_STATUS.penuh
  if (percent >= 80) return PARKING_STATUS.padat
  return PARKING_STATUS.tersedia
}

export function vehicleTypeLabel(types) {
  if (!types || !types.length) return 'Belum tersedia'
  const map = { motor: 'Motor', mobil: 'Mobil', bus: 'Bus' }
  return types.map((type) => map[type] || type).join(' & ')
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export function slugify(text = '') {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function generateTicketNumber(existing = []) {
  const year = new Date().getFullYear()
  const numbers = existing
    .map((report) => String(report.ticketNumber || ''))
    .map((ticket) => Number(ticket.split('-').pop()))
    .filter((n) => !Number.isNaN(n))
  const next = (numbers.length ? Math.max(...numbers) : 0) + 1
  return `SPK-${year}-${String(next).padStart(4, '0')}`
}

export function paginate(items, page, perPage = 10) {
  const totalPages = Math.max(1, Math.ceil(items.length / perPage))
  const safePage = Math.min(Math.max(1, page), totalPages)
  return {
    items: items.slice((safePage - 1) * perPage, safePage * perPage),
    totalPages,
    page: safePage,
    total: items.length,
  }
}

export function downloadCSV(filename, rows) {
  if (!rows?.length) return
  const headers = Object.keys(rows[0])
  const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const csv = [headers.map(escape).join(';'), ...rows.map((row) => headers.map((h) => escape(row[h])).join(';'))].join(
    '\r\n',
  )
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function debounce(fn, delay = 300) {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function passwordStrength(password = '') {
  let score = 0
  if (password.length >= 8) score += 1
  if (/[A-Z]/.test(password)) score += 1
  if (/[0-9]/.test(password)) score += 1
  if (/[^A-Za-z0-9]/.test(password)) score += 1
  const labels = ['Sangat lemah', 'Lemah', 'Cukup', 'Kuat', 'Sangat kuat']
  return { score, label: labels[score] }
}

export function sumBy(items, selector) {
  return items.reduce((total, item) => total + Number(selector(item) || 0), 0)
}

export function groupBy(items, selector) {
  return items.reduce((acc, item) => {
    const key = selector(item)
    acc[key] = acc[key] || []
    acc[key].push(item)
    return acc
  }, {})
}

export function relativeEventImpact(event) {
  const vehicles = Number(event.estimatedMotorcycles || 0) + Number(event.estimatedCars || 0)
  if (vehicles >= 1500) return { label: 'Kepadatan Tinggi', tone: 'warning' }
  if (vehicles >= 500) return { label: 'Dampak Sedang', tone: 'success' }
  return { label: 'Dampak Rendah', tone: 'info' }
}

export function safeArray(value) {
  if (Array.isArray(value)) return value
  if (typeof value === 'string' && value) return value.split(',').map((v) => v.trim()).filter(Boolean)
  return []
}
