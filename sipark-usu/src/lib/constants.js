export const APP_NAME = 'SIPARK USU'
export const APP_FULL_NAME = 'Sistem Informasi Parkir Universitas Sumatera Utara'
export const CAMPUS_CENTER = { lat: 3.5655, lng: 98.6562 }

export const ROLES = {
  USER: 'user',
  OFFICER: 'officer',
  ADMIN: 'admin',
}

export const ROLE_LABEL = {
  user: 'Pengguna',
  officer: 'Petugas Parkir',
  admin: 'Administrator',
}

export const ROLE_HOME = {
  user: '/dashboard',
  officer: '/officer/dashboard',
  admin: '/admin/dashboard',
}

export const VEHICLE_TYPES = [
  { value: 'motor', label: 'Motor', icon: 'two_wheeler' },
  { value: 'mobil', label: 'Mobil', icon: 'directions_car' },
  { value: 'bus', label: 'Bus / Kendaraan Besar', icon: 'directions_bus' },
]

export const PARKING_STATUS = {
  tersedia: {
    label: 'Tersedia',
    tone: 'success',
    icon: 'check_circle',
    description: 'Sisa kapasitas masih memadai.',
  },
  padat: {
    label: 'Padat',
    tone: 'warning',
    icon: 'warning',
    description: 'Sisa kapasitas terbatas, pertimbangkan lokasi lain.',
  },
  penuh: {
    label: 'Penuh',
    tone: 'error',
    icon: 'block',
    description: 'Tidak ada slot tersisa pada pembaruan terakhir.',
  },
  tutup: {
    label: 'Tutup',
    tone: 'neutral',
    icon: 'lock',
    description: 'Lokasi sedang tidak beroperasi.',
  },
}

export const DATA_SOURCE_LABEL = {
  manual: 'Pembaruan manual petugas',
  simulasi: 'Data demonstrasi / simulasi',
  sensor: 'Sensor otomatis',
}

export const REPORT_CATEGORIES = [
  { value: 'parkir_liar', label: 'Parkir Liar', icon: 'no_crash', priorityHint: 'sedang' },
  { value: 'lokasi_penuh', label: 'Lokasi Penuh', icon: 'traffic', priorityHint: 'sedang' },
  { value: 'kerusakan_fasilitas', label: 'Kerusakan Fasilitas', icon: 'construction', priorityHint: 'sedang' },
  { value: 'kemacetan_akses', label: 'Kemacetan Akses', icon: 'traffic_jam', priorityHint: 'tinggi' },
  { value: 'jalur_darurat', label: 'Jalur Darurat Terhalang', icon: 'emergency', priorityHint: 'darurat' },
  { value: 'kehilangan', label: 'Kehilangan Barang / Kendaraan', icon: 'report', priorityHint: 'tinggi' },
]

export const REPORT_CATEGORY_LABEL = REPORT_CATEGORIES.reduce((acc, item) => {
  acc[item.value] = item.label
  return acc
}, {})

export const REPORT_STATUS = {
  baru: { label: 'Menunggu Verifikasi', tone: 'info', icon: 'schedule' },
  diverifikasi: { label: 'Terverifikasi', tone: 'info', icon: 'verified' },
  ditugaskan: { label: 'Ditugaskan', tone: 'warning', icon: 'assignment_ind' },
  dalam_penanganan: { label: 'Dalam Penanganan', tone: 'warning', icon: 'engineering' },
  selesai: { label: 'Selesai', tone: 'success', icon: 'task_alt' },
  ditolak: { label: 'Ditolak', tone: 'error', icon: 'cancel' },
}

export const REPORT_STATUS_FLOW = [
  'baru',
  'diverifikasi',
  'ditugaskan',
  'dalam_penanganan',
  'selesai',
]

export const PRIORITIES = {
  rendah: { label: 'Rendah', tone: 'neutral' },
  sedang: { label: 'Sedang', tone: 'info' },
  tinggi: { label: 'Tinggi', tone: 'warning' },
  darurat: { label: 'Darurat', tone: 'error' },
}

export const EVENT_CATEGORIES = [
  'Wisuda',
  'Seminar',
  'Pameran',
  'Olahraga',
  'Seni & Budaya',
  'Karier',
  'Akademik',
]

export const ARTICLE_CATEGORIES = [
  'Tata Tertib',
  'Tips Parkir',
  'Keselamatan',
  'Fasilitas',
  'Kegiatan Kampus',
]

export const ANNOUNCEMENT_CATEGORIES = [
  'Operasional',
  'Kegiatan',
  'Pemeliharaan',
  'Keselamatan',
]

export const NOTIFICATION_TYPES = {
  report: { icon: 'confirmation_number', label: 'Laporan' },
  task: { icon: 'assignment', label: 'Tugas' },
  announcement: { icon: 'campaign', label: 'Pengumuman' },
  system: { icon: 'info', label: 'Sistem' },
}

export const TONE_CLASSES = {
  success: 'bg-success-container text-on-success-container',
  warning: 'bg-warning-container text-on-warning-container',
  error: 'bg-light-error-container text-light-on-error-container',
  info: 'bg-light-tertiary-container text-light-on-tertiary-container',
  neutral: 'bg-light-surface-container text-light-on-surface-variant',
  gold: 'bg-light-secondary-container text-light-on-secondary-container',
}

export const TONE_TEXT_CLASSES = {
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-light-error',
  info: 'text-light-tertiary',
  neutral: 'text-light-on-surface-variant',
  gold: 'text-light-on-secondary-container',
}

export const TONE_BAR_CLASSES = {
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-light-error',
  info: 'bg-light-tertiary',
  neutral: 'bg-light-outline',
  gold: 'bg-gold-accent',
}

export const OFFICER_NAV = [
  { to: '/officer/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/officer/parking', label: 'Lokasi Parkir Saya', icon: 'local_parking' },
  { to: '/officer/tasks', label: 'Daftar Tugas', icon: 'assignment' },
  { to: '/officer/history', label: 'Riwayat Tugas', icon: 'history' },
  { to: '/officer/profile', label: 'Profil Petugas', icon: 'account_circle' },
]

export const ADMIN_NAV = [
  { group: 'Ringkasan', items: [{ to: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' }] },
  {
    group: 'Parkir & Peta',
    items: [
      { to: '/admin/parking', label: 'Manajemen Parkir', icon: 'local_parking' },
      { to: '/admin/map', label: 'Peta Kampus', icon: 'map' },
      { to: '/admin/facilities', label: 'Gedung & Fasilitas', icon: 'apartment' },
      { to: '/admin/gates', label: 'Gerbang', icon: 'door_front' },
    ],
  },
  {
    group: 'Kegiatan',
    items: [
      { to: '/admin/events', label: 'Kegiatan', icon: 'event' },
      { to: '/admin/temporary-parking', label: 'Parkir Sementara', icon: 'car_rental' },
      { to: '/admin/events/simulator', label: 'Simulasi Parkir', icon: 'calculate' },
    ],
  },
  {
    group: 'Laporan & Pengguna',
    items: [
      { to: '/admin/reports', label: 'Manajemen Laporan', icon: 'report' },
      { to: '/admin/users', label: 'Pengguna', icon: 'group' },
      { to: '/admin/officers', label: 'Petugas', icon: 'badge' },
    ],
  },
  {
    group: 'Konten & Evaluasi',
    items: [
      { to: '/admin/education', label: 'Edukasi', icon: 'menu_book' },
      { to: '/admin/announcements', label: 'Pengumuman', icon: 'campaign' },
      { to: '/admin/analytics', label: 'Analitik', icon: 'monitoring' },
      { to: '/admin/activity-logs', label: 'Activity Log', icon: 'receipt_long' },
      { to: '/admin/settings', label: 'Pengaturan', icon: 'settings' },
    ],
  },
]

export const USER_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/dashboard/reports/create', label: 'Buat Laporan', icon: 'add_alert' },
  { to: '/dashboard/reports', label: 'Riwayat Laporan', icon: 'confirmation_number' },
  { to: '/dashboard/notifications', label: 'Notifikasi', icon: 'notifications' },
  { to: '/dashboard/profile', label: 'Profil', icon: 'account_circle' },
]
