import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  ADMIN_NAV,
  APP_FULL_NAME,
  OFFICER_NAV,
  ROLE_LABEL,
  ROLE_HOME,
  USER_NAV,
} from '../../lib/constants'
import { cn } from '../../lib/utils'
import { listDocs, updateDocById } from '../../lib/store'
import { Avatar, Badge, Button, Icon } from '../ui'

/* --------------------------------- Brand --------------------------------- */

export function Brand({ variant = 'light', compact = false }) {
  const isDark = variant === 'dark'
  return (
    <Link to="/" className="flex shrink-0 items-center gap-3" aria-label="SIPARK USU — Beranda">
      <div
        className={cn(
          'flex items-center justify-center rounded-md border',
          compact ? 'h-9 w-9' : 'h-10 w-10 sm:h-11 sm:w-11',
          isDark
            ? 'border-gold-accent/40 bg-light-primary-container text-gold-accent'
            : 'border-gold-accent/40 bg-light-primary text-gold-accent',
        )}
      >
        <Icon name="local_parking" className={compact ? 'text-title-md' : 'text-headline-md'} />
      </div>
      <div className="flex flex-col">
        <span
          className={cn(
            'font-headline leading-tight tracking-tight',
            compact ? 'text-title-md' : 'text-title-md',
            isDark ? 'text-light-on-primary' : 'text-light-primary',
          )}
        >
          SIPARK USU
        </span>
        {!compact && (
          <span
            className={cn(
              'font-label text-[10px] uppercase tracking-wider sm:text-label-sm',
              isDark ? 'text-gold-accent' : 'text-light-on-surface-variant',
            )}
          >
            Universitas Sumatera Utara
          </span>
        )}
      </div>
    </Link>
  )
}

/* ------------------------------ Scroll reset ----------------------------- */

export function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

/* ------------------------------ Public layout ---------------------------- */

const PUBLIC_NAV = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/parking', label: 'Informasi Parkir' },
  { to: '/map', label: 'Peta Kampus' },
  { to: '/events', label: 'Agenda Kegiatan' },
  { to: '/education', label: 'Edukasi' },
  { to: '/report', label: 'Lapor' },
]

export function PublicLayout() {
  const { user, isDemo } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  return (
    <div className="flex min-h-screen flex-col bg-light-surface">
      {/* Utility bar */}
      <div className="bg-light-primary text-light-on-primary">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-page-margin sm:gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 py-1.5 sm:gap-x-6 sm:py-2">
            <span className="inline-flex items-center gap-1.5 font-body text-body-sm">
              <Icon name="call" className="text-body-md text-gold-accent" />
              (061) 821-1633
            </span>
            <span className="hidden items-center gap-1.5 font-body text-body-sm sm:inline-flex">
              <Icon name="mail" className="text-body-md text-gold-accent" />
              sipark@usu.ac.id
            </span>
            <span className="hidden items-center gap-1.5 font-body text-body-sm lg:inline-flex">
              <Icon name="location_on" className="text-body-md text-gold-accent" />
              Jl. Dr. T. Mansur No. 9, Kampus USU Padang Bulan, Medan
            </span>
          </div>
          <div className="flex items-center gap-4">
            {isDemo && (
              <span className="hidden items-center gap-1 rounded-full border border-gold-accent/40 px-2 py-0.5 font-label text-label-sm text-gold-accent sm:inline-flex">
                <Icon name="science" className="text-[1em]" />
                Mode Demo
              </span>
            )}
            <Link
              to="/events"
              className="hidden font-body text-body-sm text-light-on-primary-container transition-colors hover:text-light-on-primary sm:inline"
            >
              Agenda Kampus
            </Link>
            <Link
              to="/education/tata-tertib-parkir-di-lingkungan-usu"
              className="hidden font-body text-body-sm text-light-on-primary-container transition-colors hover:text-light-on-primary sm:inline"
            >
              Tata Tertib
            </Link>
            <Link
              to="/report"
              className="whitespace-nowrap bg-gold-accent px-3 py-2 font-label text-label-sm uppercase text-on-gold-accent transition-opacity hover:opacity-95 sm:px-4 sm:py-2.5"
            >
              Pusat Pelaporan
            </Link>
          </div>
        </div>
      </div>

      {/* Main navbar */}
      <header className="sticky top-0 z-40 border-b border-light-outline-variant bg-light-surface/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-20 sm:gap-4 sm:px-page-margin">
          <Brand />

          <nav aria-label="Navigasi utama" className="hidden items-center gap-6 lg:flex">
            {PUBLIC_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'border-b-2 py-1 font-label text-label-lg transition-colors duration-state-change',
                    isActive
                      ? 'border-light-primary text-light-primary'
                      : 'border-transparent text-light-on-surface hover:text-light-primary',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 sm:flex">
            {user ? (
              <>
                <Button to={ROLE_HOME[user.role] || '/dashboard'} variant="outline" size="md" icon="dashboard">
                  Dashboard
                </Button>
                <Link
                  to={ROLE_HOME[user.role] || '/dashboard'}
                  className="flex items-center gap-2 rounded-full border border-light-outline-variant py-1 pl-1 pr-3 transition-colors hover:bg-light-surface-container-low"
                >
                  <Avatar name={user.fullName} src={user.avatarUrl} size="sm" />
                  <span className="font-label text-label-sm text-light-on-surface">
                    {user.fullName?.split(' ')[0]}
                  </span>
                </Link>
              </>
            ) : (
              <>
                <Button to="/login" variant="outline" size="md">
                  Masuk
                </Button>
                <Button to="/register" size="md">
                  Daftar
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            className="rounded border border-light-outline-variant p-2 text-light-primary lg:hidden"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-label="Buka menu navigasi"
          >
            <Icon name={mobileOpen ? 'close' : 'menu'} className="text-title-md" />
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-light-outline-variant bg-light-surface px-4 py-3 sm:px-page-margin lg:hidden">
            <nav aria-label="Navigasi mobile" className="flex flex-col">
              {PUBLIC_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'rounded px-3 py-2.5 font-label text-label-lg',
                      isActive ? 'bg-light-surface-container-low text-light-primary' : 'text-light-on-surface',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-3 flex gap-2 border-t border-light-outline-variant pt-3">
              {user ? (
                <Button to={ROLE_HOME[user.role] || '/dashboard'} className="flex-1">
                  Buka Dashboard
                </Button>
              ) : (
                <>
                  <Button to="/login" variant="outline" className="flex-1">
                    Masuk
                  </Button>
                  <Button to="/register" className="flex-1">
                    Daftar
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-light-primary text-light-on-primary">
        <div className="mx-auto max-w-7xl px-page-margin py-8 sm:py-12">
          <div className="grid grid-cols-1 gap-6 sm:gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-1">
              <Brand variant="dark" />
              <p className="mt-4 font-body text-body-sm text-light-on-primary-container">
                {APP_FULL_NAME}. Prototipe akademik untuk informasi dan pengelolaan parkir kampus.
              </p>
              <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-gold-accent/40 px-2.5 py-1 font-label text-label-sm text-gold-accent">
                <Icon name="verified_user" className="text-[1em]" />
                Prototipe Etika Profesi
              </p>
            </div>
            <div>
              <h2 className="font-label text-label-sm uppercase tracking-wider text-gold-accent">Layanan</h2>
              <ul className="mt-3 space-y-2 font-body text-body-sm text-light-on-primary-container">
                <li><Link className="hover:text-light-on-primary" to="/parking">Informasi Parkir</Link></li>
                <li><Link className="hover:text-light-on-primary" to="/map">Peta Kampus</Link></li>
                <li><Link className="hover:text-light-on-primary" to="/events">Agenda Kegiatan</Link></li>
                <li><Link className="hover:text-light-on-primary" to="/report">Pusat Pelaporan</Link></li>
              </ul>
            </div>
            <div>
              <h2 className="font-label text-label-sm uppercase tracking-wider text-gold-accent">Informasi</h2>
              <ul className="mt-3 space-y-2 font-body text-body-sm text-light-on-primary-container">
                <li><Link className="hover:text-light-on-primary" to="/education">Edukasi &amp; Tata Tertib</Link></li>
                <li><Link className="hover:text-light-on-primary" to="/announcements/ann-01">Pengumuman</Link></li>
                <li><Link className="hover:text-light-on-primary" to="/403">Kebijakan Akses</Link></li>
                <li><Link className="hover:text-light-on-primary" to="/maintenance">Status Layanan</Link></li>
              </ul>
            </div>
            <div>
              <h2 className="font-label text-label-sm uppercase tracking-wider text-gold-accent">Kontak</h2>
              <ul className="mt-3 space-y-3 font-body text-body-sm text-light-on-primary-container">
                <li className="flex gap-2">
                  <Icon name="location_on" className="mt-0.5 text-title-md text-gold-accent" />
                  Jl. Dr. T. Mansur No. 9, Kampus USU Padang Bulan, Medan 20155
                </li>
                <li className="flex gap-2">
                  <Icon name="call" className="mt-0.5 text-title-md text-gold-accent" />
                  (061) 821-1633
                </li>
                <li className="flex gap-2">
                  <Icon name="mail" className="mt-0.5 text-title-md text-gold-accent" />
                  sipark@usu.ac.id
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-light-on-primary/15 pt-6 md:flex-row md:items-center">
            <p className="font-body text-body-sm text-light-on-primary-container">
              © {new Date().getFullYear()} SIPARK USU. Data pada prototipe ini bersifat demonstrasi.
            </p>
            <p className="font-body text-body-sm text-light-on-primary-container">
              Bukan integrasi resmi dengan sistem Universitas Sumatera Utara.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

/* ------------------------------- Auth layout ----------------------------- */

export function AuthLayout() {
  return (
    <div className="flex min-h-screen bg-light-surface">
      <aside className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-light-primary p-10 text-light-on-primary lg:flex">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #E5B342 0, transparent 35%), radial-gradient(circle at 80% 70%, #3B6752 0, transparent 45%)',
          }}
        />
        <div className="relative">
          <Brand variant="dark" />
          <p className="mt-10 max-w-md font-headline text-headline-lg text-light-on-primary text-balance">
            Parkir kampus tertib, akses mudah.
          </p>
          <p className="mt-4 max-w-md font-body text-body-lg text-light-on-primary-container">
            Satu pusat informasi dan pengelolaan parkir Universitas Sumatera Utara: kapasitas,
            peta, kegiatan, dan pelaporan dalam satu tempat.
          </p>
        </div>
        <div className="relative space-y-4">
          {[
            { icon: 'pin_drop', title: 'Direktori lokasi', text: 'Temukan area parkir sesuai jenis kendaraan.' },
            { icon: 'map', title: 'Peta kampus', text: 'Lihat marker parkir, gerbang, dan fasilitas.' },
            { icon: 'confirmation_number', title: 'Pelaporan tertelusur', text: 'Setiap laporan memiliki nomor tiket dan riwayat.' },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3 rounded-md border border-light-on-primary/15 bg-light-primary-container/60 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-accent text-on-gold-accent">
                <Icon name={item.icon} className="text-title-md" />
              </span>
              <div>
                <p className="font-label text-label-lg text-light-on-primary">{item.title}</p>
                <p className="font-body text-body-sm text-light-on-primary-container">{item.text}</p>
              </div>
            </div>
          ))}
          <p className="font-body text-body-sm text-light-on-primary-container">
            Data pada prototipe ini bersifat demonstrasi dan bukan pantauan real-time.
          </p>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-light-outline-variant p-5 lg:hidden">
          <Brand compact />
          <Link to="/" className="font-label text-label-sm text-light-primary">
            Kembali ke Beranda
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </div>
        <div className="hidden items-center justify-between border-t border-light-outline-variant px-8 py-4 lg:flex">
          <Link to="/" className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant hover:text-light-primary">
            <Icon name="arrow_back" className="text-[1.1em]" />
            Kembali ke beranda
          </Link>
          <span className="font-body text-body-sm text-light-outline">SIPARK USU • Prototipe Akademik</span>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------- Notification menu -------------------------- */

function NotificationMenu({ user }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    if (!user) return
    listDocs('notifications', { where: { field: 'userId', value: user.id }, filter: (item) => item.userId === user.id }).then((data) =>
      setItems(data.slice(0, 6)),
    )
  }, [user, open])

  const unread = items.filter((item) => !item.readAt).length

  async function openItem(item) {
    if (!item.readAt) {
      await updateDocById('notifications', item.id, { readAt: new Date().toISOString() })
      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id ? { ...entry, readAt: new Date().toISOString() } : entry,
        ),
      )
    }
    setOpen(false)
    if (item.targetType === 'report') {
      const base =
        user.role === 'admin'
          ? `/admin/reports/${item.targetId}`
          : user.role === 'officer'
            ? `/officer/tasks/${item.targetId}`
            : `/dashboard/reports/${item.targetId}`
      navigate(base)
    } else if (item.targetType === 'announcement') {
      navigate(`/announcements/${item.targetId}`)
    } else if (item.targetType === 'event') {
      navigate(`/events/${item.targetId}`)
    } else if (user.role === 'user') {
      navigate('/dashboard/notifications')
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative rounded-full p-2 text-light-on-surface-variant transition-colors hover:bg-light-surface-container"
        aria-label="Notifikasi"
        aria-expanded={open}
      >
        <Icon name="notifications" className="text-title-md" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-light-error px-1 font-mono text-[9px] text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-[calc(100vw-2rem)] max-w-80 overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-float">
            <div className="flex items-center justify-between border-b border-light-outline-variant px-4 py-3">
              <p className="font-label text-label-lg text-light-on-surface">Notifikasi</p>
              <Badge tone="info">{unread} baru</Badge>
            </div>
            {items.length === 0 ? (
              <p className="px-4 py-6 text-center font-body text-body-sm text-light-on-surface-variant">
                Belum ada notifikasi.
              </p>
            ) : (
              <ul className="max-h-80 divide-y divide-light-outline-variant overflow-y-auto">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => openItem(item)}
                      className={cn(
                        'flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-light-surface-container-low',
                        !item.readAt && 'bg-light-surface-container-low/60',
                      )}
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-light-surface-container text-light-primary">
                        <Icon name={item.type === 'task' ? 'assignment' : item.type === 'announcement' ? 'campaign' : 'confirmation_number'} className="text-title-md" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-label text-label-sm text-light-on-surface">{item.title}</span>
                        <span className="mt-0.5 block line-clamp-2 font-body text-body-sm text-light-on-surface-variant">
                          {item.message}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {user.role === 'user' && (
              <Link
                to="/dashboard/notifications"
                onClick={() => setOpen(false)}
                className="block border-t border-light-outline-variant px-4 py-2.5 text-center font-label text-label-sm text-light-primary hover:bg-light-surface-container-low"
              >
                Lihat semua notifikasi
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  )
}

/* ---------------------------- Dashboard layout --------------------------- */

function NavItems({ items, onNavigate }) {
  return items.map((item) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.end ?? true}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-2.5 rounded px-3 py-2 font-body text-body-sm transition-colors',
          isActive
            ? 'bg-gold-accent font-label text-on-gold-accent'
            : 'text-light-on-primary-container hover:bg-light-primary-container hover:text-light-on-primary',
        )
      }
    >
      <Icon name={item.icon} className="text-title-md" />
      {item.label}
    </NavLink>
  ))
}

export function DashboardLayout({ role, children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const isAdmin = role === 'admin'
  const navConfig =
    role === 'admin'
      ? ADMIN_NAV
      : [{ group: null, items: role === 'officer' ? OFFICER_NAV : USER_NAV }]

  const roleLabel = isAdmin ? 'Admin Panel' : role === 'officer' ? 'Petugas Parkir' : 'Ruang Pengguna'

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  const sidebar = (
    <div className="flex h-full flex-col justify-between bg-light-primary text-light-on-primary">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex items-center gap-3 border-b border-light-on-primary/15 p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-gold-accent/40 bg-light-primary-container text-gold-accent">
            <Icon name={isAdmin ? 'admin_panel_settings' : role === 'officer' ? 'badge' : 'account_circle'} className="text-title-md" />
          </div>
          <div className="min-w-0">
            <p className="font-headline text-title-md text-light-on-primary">SIPARK USU</p>
            <p className="font-label text-label-sm uppercase text-gold-accent">{roleLabel}</p>
          </div>
        </div>

        <nav aria-label={`Sidebar ${roleLabel}`} className="flex flex-col gap-3 p-3">
          {navConfig.map((group, index) => (
            <div key={group.group || index} className="flex flex-col gap-0.5">
              {group.group && (
                <p className="px-3 pb-1 pt-2 font-label text-label-sm uppercase tracking-wider text-light-on-primary-container/70">
                  {group.group}
                </p>
              )}
              <NavItems items={group.items} onNavigate={() => setMobileOpen(false)} />
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-light-on-primary/15 p-3">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded px-3 py-2 font-body text-body-sm text-light-on-primary-container transition-colors hover:bg-light-primary-container"
        >
          <Icon name="public" className="text-title-md" />
          Lihat Situs Publik
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded px-3 py-2 font-body text-body-sm text-light-on-primary-container transition-colors hover:bg-light-primary-container"
        >
          <Icon name="logout" className="text-title-md" />
          Keluar
        </button>
        <div className="mt-2 rounded bg-light-primary-container p-3">
          <p className="font-label text-label-sm text-light-on-primary">{user?.fullName}</p>
          <p className="break-all font-body text-body-sm text-light-on-primary-container">{user?.email}</p>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-light-surface-container-low">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">{sidebar}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-light-primary-container/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-[min(18rem,85vw)] shadow-float">{sidebar}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-light-outline-variant bg-light-surface px-3 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded p-1.5 text-light-on-surface-variant hover:bg-light-surface-container lg:hidden"
              aria-label="Buka sidebar"
            >
              <Icon name="menu" className="text-title-md" />
            </button>
            <div className="hidden items-center gap-2 rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 sm:flex">
              <Icon name="verified" className="text-title-md text-light-primary" />
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {isAdmin ? 'Mode Administrator' : role === 'officer' ? 'Mode Petugas' : 'Mode Pengguna'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <NotificationMenu user={user} />
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((value) => !value)}
                className="flex items-center gap-2 rounded-full border border-light-outline-variant py-1 pl-1 pr-2 transition-colors hover:bg-light-surface-container-low"
                aria-expanded={profileOpen}
              >
                <Avatar name={user?.fullName} src={user?.avatarUrl} size="sm" />
                <span className="hidden max-w-[140px] truncate font-label text-label-sm text-light-on-surface md:block">
                  {user?.fullName}
                </span>
                <Icon name="expand_more" className="text-body-md text-light-on-surface-variant" />
              </button>
              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-float">
                    <div className="border-b border-light-outline-variant px-4 py-3">
                      <p className="font-label text-label-lg text-light-on-surface">{user?.fullName}</p>
                      <p className="break-all font-body text-body-sm text-light-on-surface-variant">{user?.email}</p>
                      <Badge tone="gold" className="mt-1.5">{ROLE_LABEL[user?.role]}</Badge>
                    </div>
                    <Link
                      to={
                        role === 'admin'
                          ? '/admin/settings'
                          : role === 'officer'
                            ? '/officer/profile'
                            : '/dashboard/profile'
                      }
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 font-body text-body-sm text-light-on-surface hover:bg-light-surface-container-low"
                    >
                      <Icon name="manage_accounts" className="text-title-md" />
                      {role === 'admin' ? 'Pengaturan Sistem' : 'Profil Saya'}
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 border-t border-light-outline-variant px-4 py-2.5 text-left font-body text-body-sm text-light-error hover:bg-light-error-container/40"
                    >
                      <Icon name="logout" className="text-title-md" />
                      Keluar
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="w-full flex-1 p-3 sm:p-6">
          <div className="mx-auto w-full max-w-6xl animate-fade-in">{children}</div>
        </main>

        <footer className="border-t border-light-outline-variant bg-light-surface px-4 py-3 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 font-body text-body-sm text-light-on-surface-variant">
            <span>SIPARK USU — Prototipe Akademik Etika Profesi</span>
            <span>Data demonstrasi, bukan pantauan real-time.</span>
          </div>
        </footer>
      </div>
    </div>
  )
}

/* ------------------------------- Role shells ----------------------------- */

function FullPageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-light-surface">
      <div className="flex flex-col items-center gap-3">
        <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-light-primary border-t-transparent" />
        <p className="font-body text-body-sm text-light-on-surface-variant">Memuat sesi…</p>
      </div>
    </div>
  )
}

export function RequireAuth({ roles, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <FullPageLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (roles && !roles.includes(user.role)) return <Navigate to="/403" replace />
  return children
}

function Shell({ role }) {
  return (
    <RequireAuth roles={[role]}>
      <DashboardLayout role={role}>
        <Outlet />
      </DashboardLayout>
    </RequireAuth>
  )
}

export function UserShell() {
  return <Shell role="user" />
}

export function OfficerShell() {
  return <Shell role="officer" />
}

export function AdminShell() {
  return <Shell role="admin" />
}
