import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useCollection } from '../../hooks/useData'
import { REPORT_CATEGORIES, REPORT_STATUS } from '../../lib/constants'
import {
  formatDate,
  formatDateTime,
  formatNumber,
  occupancyPercent,
  timeAgo,
} from '../../lib/utils'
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
  ParkingStatusBadge,
  ProgressBar,
  StatCard,
} from '../../components/ui'

const CHART_COLORS = ['#13412E', '#3B6752', '#E5B342', '#B45309', '#BA1A1A', '#717973']

const QUICK_ACTIONS = [
  { to: '/admin/parking/create', icon: 'add_location_alt', label: 'Tambah Lokasi Parkir' },
  { to: '/admin/events/create', icon: 'event', label: 'Buat Kegiatan' },
  { to: '/admin/reports', icon: 'report', label: 'Kelola Laporan' },
  { to: '/admin/events/simulator', icon: 'calculate', label: 'Simulasi Parkir' },
  { to: '/admin/announcements/create', icon: 'campaign', label: 'Buat Pengumuman' },
  { to: '/admin/analytics', icon: 'monitoring', label: 'Lihat Analitik' },
]

function dayKey(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString().slice(0, 10)
}

export default function AdminDashboard() {
  const { data: locations, loading: loadingLocations } = useCollection('parking_locations')
  const { data: reports, loading: loadingReports } = useCollection('reports')
  const { data: events } = useCollection('events')
  const { data: users } = useCollection('users')
  const { data: logs } = useCollection('activity_logs')
  const { data: updates } = useCollection('parking_updates')

  const totalCapacity = locations.reduce((total, item) => total + Number(item.capacity || 0), 0)
  const totalOccupied = locations.reduce((total, item) => total + Number(item.occupiedCount || 0), 0)
  const avgOccupancy = totalCapacity ? Math.round((totalOccupied / totalCapacity) * 100) : 0

  const openReports = reports.filter((report) => !['selesai', 'ditolak'].includes(report.status))
  const urgentReports = reports.filter(
    (report) => ['tinggi', 'darurat'].includes(report.priority) && !['selesai', 'ditolak'].includes(report.status),
  )
  const newReports = reports.filter((report) => report.status === 'baru')

  const crowded = useMemo(
    () =>
      [...locations]
        .sort((a, b) => occupancyPercent(b) - occupancyPercent(a))
        .slice(0, 5),
    [locations],
  )

  const upcomingEvents = useMemo(
    () =>
      events
        .filter((event) => event.publicationStatus === 'published' && event.eventStatus === 'akan_datang')
        .sort((a, b) => new Date(a.startAt) - new Date(b.startAt))
        .slice(0, 4),
    [events],
  )

  const officerActivity = useMemo(
    () => logs.filter((log) => log.actorRole === 'officer').slice(0, 5),
    [logs],
  )

  const trend = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date()
      date.setDate(date.getDate() - (6 - index))
      return {
        key: date.toISOString().slice(0, 10),
        label: new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(date),
        laporan: 0,
        selesai: 0,
      }
    })
    const byKey = new Map(days.map((item) => [item.key, item]))
    reports.forEach((report) => {
      const key = dayKey(report.createdAt)
      const bucket = key && byKey.get(key)
      if (bucket) bucket.laporan += 1
      if (report.status === 'selesai') {
        const resolvedKey = dayKey(report.resolvedAt || report.updatedAt)
        const resolvedBucket = resolvedKey && byKey.get(resolvedKey)
        if (resolvedBucket) resolvedBucket.selesai += 1
      }
    })
    return days
  }, [reports])

  const categoryData = useMemo(
    () =>
      REPORT_CATEGORIES.map((category) => ({
        name: category.label,
        value: reports.filter((report) => report.category === category.value).length,
      })).filter((item) => item.value > 0),
    [reports],
  )

  const statusCounts = Object.entries(REPORT_STATUS).map(([key, meta]) => ({
    key,
    label: meta.label,
    count: reports.filter((report) => report.status === key).length,
    meta,
  }))

  const officers = users.filter((user) => user.role === 'officer')
  const activeOfficers = officers.filter((user) => user.accountStatus === 'aktif')
  const lastUpdate = [...updates].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Dashboard Admin"
        title="Ringkasan Operasional Parkir"
        description={`${formatDate(new Date(), { weekday: 'long' })} • Pantau kapasitas, laporan, kegiatan, dan aktivitas petugas dalam satu tampilan.`}
        actions={
          <>
            <Button to="/admin/reports" variant="outline" icon="report">
              Kelola Laporan
            </Button>
            <Button to="/admin/parking/create" icon="add_location_alt">
              Tambah Lokasi
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Lokasi Parkir"
          value={formatNumber(locations.length)}
          icon="local_parking"
          hint={`${formatNumber(totalCapacity)} slot total`}
          to="/admin/parking"
        />
        <StatCard
          label="Okupansi Rata-rata"
          value={`${avgOccupancy}%`}
          icon="speed"
          tone={avgOccupancy >= 90 ? 'error' : avgOccupancy >= 80 ? 'warning' : 'success'}
          hint={`${formatNumber(totalOccupied)} kendaraan tercatat`}
        />
        <StatCard
          label="Laporan Aktif"
          value={formatNumber(openReports.length)}
          icon="report"
          tone={openReports.length ? 'warning' : 'neutral'}
          hint={`${formatNumber(newReports.length)} menunggu verifikasi`}
          to="/admin/reports"
        />
        <StatCard
          label="Laporan Prioritas Tinggi"
          value={formatNumber(urgentReports.length)}
          icon="priority_high"
          tone={urgentReports.length ? 'error' : 'neutral'}
          hint="Tinggi & darurat, belum selesai"
          to="/admin/reports"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="p-5 xl:col-span-8">
          <CardHeader
            title="Tren laporan 7 hari terakhir"
            description="Jumlah laporan masuk dan laporan selesai per hari."
            action={<Badge tone="neutral" icon="science">Data demonstrasi</Badge>}
          />
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="reportGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#13412E" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#13412E" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="doneGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E5B342" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#E5B342" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E7E3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#5B6B60' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#5B6B60' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: '1px solid #E1E7E3', fontSize: 12 }}
                  labelStyle={{ color: '#13412E', fontWeight: 600 }}
                />
                <Area type="monotone" dataKey="laporan" name="Laporan masuk" stroke="#13412E" strokeWidth={2} fill="url(#reportGradient)" />
                <Area type="monotone" dataKey="selesai" name="Laporan selesai" stroke="#E5B342" strokeWidth={2} fill="url(#doneGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 xl:col-span-4">
          <CardHeader title="Status laporan" description="Distribusi seluruh laporan." />
          {loadingReports ? (
            <LoadingState />
          ) : (
            <ul className="mt-4 space-y-2.5">
              {statusCounts.map((item) => (
                <li key={item.key}>
                  <div className="flex items-center justify-between gap-2 font-body text-body-sm">
                    <span className="inline-flex items-center gap-1.5 text-light-on-surface-variant">
                      <Icon name={item.meta.icon} className="text-[1.1em] text-light-primary" />
                      {item.label}
                    </span>
                    <span className="font-mono tabular-nums text-light-on-surface">{formatNumber(item.count)}</span>
                  </div>
                  <ProgressBar
                    value={reports.length ? (item.count / reports.length) * 100 : 0}
                    tone={item.meta.tone === 'error' ? 'error' : item.meta.tone === 'warning' ? 'warning' : item.meta.tone === 'success' ? 'success' : 'info'}
                    className="mt-1"
                  />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5 xl:col-span-7">
          <CardHeader
            title="Lokasi paling padat"
            description="Berdasarkan pembaruan kapasitas terakhir petugas."
            action={
              <Link to="/admin/parking" className="font-label text-label-sm text-light-primary hover:underline">
                Semua lokasi
              </Link>
            }
          />
          {loadingLocations ? (
            <LoadingState />
          ) : crowded.length === 0 ? (
            <EmptyState icon="local_parking" title="Belum ada data lokasi" />
          ) : (
            <ul className="mt-4 space-y-3">
              {crowded.map((location) => (
                <li key={location.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      to={`/admin/parking/${location.id}/edit`}
                      className="font-label text-label-lg text-light-on-surface hover:text-light-primary"
                    >
                      {location.name}
                    </Link>
                    <div className="flex items-center gap-2">
                      <ParkingStatusBadge location={location} />
                      <span className="font-mono text-mono-md tabular-nums text-light-on-surface">
                        {occupancyPercent(location)}%
                      </span>
                    </div>
                  </div>
                  <ProgressBar
                    value={occupancyPercent(location)}
                    tone={occupancyPercent(location) >= 100 ? 'error' : occupancyPercent(location) >= 80 ? 'warning' : 'success'}
                    className="mt-1"
                  />
                  <p className="mt-1 font-body text-body-sm text-light-outline">
                    {formatNumber(location.occupiedCount)} / {formatNumber(location.capacity)} slot • {location.areaName}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5 xl:col-span-5">
          <CardHeader title="Kategori laporan" description="Sebaran laporan berdasarkan kategori." />
          {categoryData.length === 0 ? (
            <EmptyState icon="pie_chart" title="Belum ada laporan" />
          ) : (
            <>
              <div className="mt-2 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={44} outerRadius={72} paddingAngle={2}>
                      {categoryData.map((entry, index) => (
                        <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E1E7E3', fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {categoryData.map((entry, index) => (
                  <li key={entry.name} className="flex items-center gap-1.5 font-body text-body-sm text-light-on-surface-variant">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                    />
                    <span className="truncate">{entry.name}</span>
                    <span className="ml-auto font-mono tabular-nums text-light-on-surface">{entry.value}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        <Card className="p-5 xl:col-span-7">
          <CardHeader
            title="Kegiatan mendatang"
            description="Perkiraan dampak parkir dari agenda kampus."
            action={
              <Link to="/admin/events" className="font-label text-label-sm text-light-primary hover:underline">
                Kelola kegiatan
              </Link>
            }
          />
          {upcomingEvents.length === 0 ? (
            <EmptyState icon="event_available" title="Tidak ada kegiatan mendatang" />
          ) : (
            <ul className="mt-4 divide-y divide-light-outline-variant">
              {upcomingEvents.map((event) => (
                <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <Link to={`/admin/events/${event.id}/edit`} className="font-title text-title-md text-light-on-surface hover:text-light-primary">
                      {event.name}
                    </Link>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {formatDateTime(event.startAt)} • {event.venue}
                    </p>
                  </div>
                  <Badge tone="gold" icon="directions_car">
                    {formatNumber(Number(event.estimatedMotorcycles || 0) + Number(event.estimatedCars || 0))} kendaraan
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5 xl:col-span-5">
          <CardHeader
            title="Aktivitas petugas"
            description="Pembaruan terakhir dari lapangan."
            action={
              <Link to="/admin/activity-logs" className="font-label text-label-sm text-light-primary hover:underline">
                Activity log
              </Link>
            }
          />
          {officerActivity.length === 0 ? (
            <p className="mt-3 font-body text-body-sm text-light-on-surface-variant">Belum ada aktivitas petugas.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {officerActivity.map((log) => (
                <li key={log.id} className="border-b border-light-outline-variant pb-2.5 last:border-0 last:pb-0">
                  <p className="font-label text-label-sm text-light-on-surface">{log.actorName}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{log.action}</p>
                  <p className="font-body text-body-sm text-light-outline">{timeAgo(log.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 rounded border border-light-outline-variant bg-light-surface-container-low p-2.5">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {formatNumber(activeOfficers.length)} petugas aktif dari {formatNumber(officers.length)} terdaftar.
            </p>
            {lastUpdate && (
              <p className="font-body text-body-sm text-light-outline">
                Pembaruan kapasitas terakhir {timeAgo(lastUpdate.createdAt)}.
              </p>
            )}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <CardHeader title="Aksi cepat" description="Pintasan tugas administrasi yang sering digunakan." />
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {QUICK_ACTIONS.map((action) => (
            <Link
              key={action.to}
              to={action.to}
              className="flex flex-col items-center gap-2 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-4 text-center transition-all hover:-translate-y-0.5 hover:border-light-primary hover:shadow-card"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-light-surface-container-low text-light-primary">
                <Icon name={action.icon} className="text-title-md" />
              </span>
              <span className="font-label text-label-sm text-light-on-surface">{action.label}</span>
            </Link>
          ))}
        </div>
      </Card>

      <DataModeNotice />
    </div>
  )
}
