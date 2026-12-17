import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useCollection } from '../../hooks/useData'
import { REPORT_CATEGORY_LABEL, REPORT_STATUS } from '../../lib/constants'
import { formatDate, formatDateTime, formatNumber, timeAgo } from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DataModeNotice,
  EmptyState,
  Icon,
  LoadingState,
  PageHeader,
  ReportStatusBadge,
  StatCard,
} from '../../components/ui'

const QUICK_ACTIONS = [
  { to: '/dashboard/reports/create', icon: 'add_alert', title: 'Buat Laporan', text: 'Sampaikan kendala parkir dengan bukti.' },
  { to: '/dashboard/reports', icon: 'confirmation_number', title: 'Riwayat Laporan', text: 'Lacak status dan riwayat penanganan.' },
  { to: '/map', icon: 'map', title: 'Peta Kampus', text: 'Cari lokasi parkir terdekat.' },
  { to: '/dashboard/notifications', icon: 'notifications', title: 'Notifikasi', text: 'Lihat pembaruan laporan Anda.' },
]

export default function UserDashboard() {
  const { user } = useAuth()
  const { data: reports, loading } = useCollection('reports', {
    where: { field: 'reporterId', value: user?.id },
    filter: (item) => item.reporterId === user?.id,
  })
  const { data: notifications } = useCollection('notifications', {
    where: { field: 'userId', value: user?.id },
    filter: (item) => item.userId === user?.id,
  })
  const { data: events } = useCollection('events')
  const { data: announcements } = useCollection('announcements')

  const activeReports = reports.filter((item) => !['selesai', 'ditolak'].includes(item.status))
  const completedReports = reports.filter((item) => item.status === 'selesai')
  const unread = notifications.filter((item) => !item.readAt)

  const upcomingEvents = useMemo(
    () =>
      events
        .filter((event) => event.publicationStatus === 'published' && event.eventStatus === 'akan_datang')
        .sort((a, b) => new Date(a.startAt) - new Date(b.startAt))
        .slice(0, 2),
    [events],
  )

  const publishedAnnouncements = useMemo(
    () =>
      announcements
        .filter((item) => item.publicationStatus === 'published')
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 3),
    [announcements],
  )

  const firstName = user?.fullName?.split(' ')[0] || 'Pengguna'

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Dashboard Pengguna"
        title={`Selamat datang, ${firstName}`}
        description={`${formatDate(new Date(), { weekday: 'long' })} • Pantau laporan parkir Anda dan informasi kampus terbaru.`}
        actions={
          <Button to="/dashboard/reports/create" icon="add_alert">
            Buat Laporan
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Laporan" value={formatNumber(reports.length)} icon="confirmation_number" />
        <StatCard label="Laporan Aktif" value={formatNumber(activeReports.length)} icon="pending_actions" tone={activeReports.length ? 'warning' : 'neutral'} />
        <StatCard label="Selesai" value={formatNumber(completedReports.length)} icon="task_alt" tone="success" />
        <StatCard
          label="Notifikasi Belum Dibaca"
          value={formatNumber(unread.length)}
          icon="notifications"
          tone={unread.length ? 'warning' : 'neutral'}
          to="/dashboard/notifications"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <Card className="p-5">
            <CardHeader
              title="Laporan terbaru"
              description="Status terakhir dari laporan yang Anda kirim."
              action={
                <Link to="/dashboard/reports" className="font-label text-label-sm text-light-primary hover:underline">
                  Lihat semua
                </Link>
              }
            />
            {loading ? (
              <LoadingState />
            ) : reports.length === 0 ? (
              <EmptyState
                icon="confirmation_number"
                title="Belum ada laporan"
                description="Laporan yang Anda kirim akan muncul di sini beserta status penanganannya."
                action={<Button to="/dashboard/reports/create" icon="add_alert">Buat Laporan Pertama</Button>}
              />
            ) : (
              <ul className="mt-4 divide-y divide-light-outline-variant">
                {reports.slice(0, 4).map((report) => (
                  <li key={report.id}>
                    <Link
                      to={`/dashboard/reports/${report.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 transition-colors hover:bg-light-surface-container-low"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-mono-md text-light-primary">{report.ticketNumber}</p>
                        <p className="font-body text-body-sm text-light-on-surface">
                          {REPORT_CATEGORY_LABEL[report.category] || report.category} • {report.locationDescription}
                        </p>
                        <p className="font-body text-body-sm text-light-outline">{timeAgo(report.createdAt)}</p>
                      </div>
                      <ReportStatusBadge status={report.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <div>
            <h2 className="mb-3 font-headline text-headline-sm text-light-on-surface">Aksi cepat</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {QUICK_ACTIONS.map((action) => (
                <Link
                  key={action.to}
                  to={action.to}
                  className="flex items-start gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-4 transition-all hover:-translate-y-0.5 hover:border-light-primary hover:shadow-card"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-light-surface-container-low text-light-primary">
                    <Icon name={action.icon} className="text-title-md" />
                  </span>
                  <div>
                    <p className="font-title text-title-md text-light-on-surface">{action.title}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">{action.text}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <Card className="p-5">
            <CardHeader title="Kegiatan mendatang" description="Perhatikan dampak parkir dari agenda kampus." />
            {upcomingEvents.length === 0 ? (
              <EmptyState icon="event_available" title="Tidak ada kegiatan mendatang" />
            ) : (
              <ul className="mt-4 divide-y divide-light-outline-variant">
                {upcomingEvents.map((event) => (
                  <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <Link to={`/events/${event.id}`} className="font-title text-title-md text-light-on-surface hover:text-light-primary">
                        {event.name}
                      </Link>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {formatDateTime(event.startAt)} • {event.venue}
                      </p>
                    </div>
                    <Badge tone="gold">{formatNumber(event.estimatedMotorcycles + event.estimatedCars)} kendaraan</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <Card className="p-5">
            <CardHeader title="Pengumuman" description="Informasi operasional terbaru." />
            <ul className="mt-3 space-y-3">
              {publishedAnnouncements.map((item) => (
                <li key={item.id} className="border-b border-light-outline-variant pb-3 last:border-0 last:pb-0">
                  <Link to={`/announcements/${item.id}`} className="font-label text-label-sm text-light-primary hover:underline">
                    {item.title}
                  </Link>
                  <p className="mt-0.5 font-body text-body-sm text-light-on-surface-variant">
                    {item.category} • {formatDate(item.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <CardHeader title="Notifikasi terbaru" />
            {unread.length === 0 ? (
              <p className="mt-3 font-body text-body-sm text-light-on-surface-variant">Semua notifikasi sudah dibaca.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {unread.slice(0, 3).map((item) => (
                  <li key={item.id} className="rounded border border-light-outline-variant p-2.5">
                    <p className="font-label text-label-sm text-light-on-surface">{item.title}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">{timeAgo(item.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
            <Button to="/dashboard/notifications" variant="outline" className="mt-3 w-full" size="sm">
              Lihat semua notifikasi
            </Button>
          </Card>

          <Card className="p-5">
            <CardHeader title="Ringkasan status" />
            <ul className="mt-3 space-y-2">
              {Object.entries(REPORT_STATUS).map(([key, meta]) => {
                const count = reports.filter((report) => report.status === key).length
                return (
                  <li key={key} className="flex items-center justify-between font-body text-body-sm">
                    <span className="inline-flex items-center gap-1.5 text-light-on-surface-variant">
                      <Icon name={meta.icon} className="text-[1.1em] text-light-primary" />
                      {meta.label}
                    </span>
                    <span className="font-mono tabular-nums text-light-on-surface">{count}</span>
                  </li>
                )
              })}
            </ul>
          </Card>

          <DataModeNotice />
        </aside>
      </div>
    </div>
  )
}
