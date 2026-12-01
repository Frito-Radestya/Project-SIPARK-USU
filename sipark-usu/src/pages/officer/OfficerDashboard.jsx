import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useCollection } from '../../hooks/useData'
import { PRIORITIES, REPORT_CATEGORY_LABEL, REPORT_STATUS } from '../../lib/constants'
import { formatDate, formatNumber, isStale, occupancyPercent, remainingSlots, timeAgo } from '../../lib/utils'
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
  ReportStatusBadge,
  StatCard,
} from '../../components/ui'

export default function OfficerDashboard() {
  const { user } = useAuth()
  const { data: locations, loading: loadingLocations } = useCollection('parking_locations')
  const { data: reports, loading: loadingReports } = useCollection('reports')
  const { data: updates } = useCollection('parking_updates')

  const myLocations = useMemo(
    () =>
      locations.filter(
        (location) =>
          location.assignedOfficerId === user?.id ||
          (user?.assignedLocationIds || []).includes(location.id),
      ),
    [locations, user],
  )

  const myLocationIds = myLocations.map((location) => location.id)

  const myTasks = useMemo(
    () => reports.filter((report) => report.assignedOfficerId === user?.id),
    [reports, user],
  )

  const activeTasks = myTasks.filter((report) => !['selesai', 'ditolak'].includes(report.status))
  const completedTasks = myTasks.filter((report) => report.status === 'selesai')

  const myUpdates = useMemo(
    () =>
      updates
        .filter((item) => item.officerId === user?.id || myLocationIds.includes(item.parkingLocationId))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5),
    [updates, user, myLocationIds],
  )

  const unassignedPriority = reports.filter(
    (report) =>
      !report.assignedOfficerId &&
      ['baru', 'diverifikasi'].includes(report.status) &&
      ['tinggi', 'darurat'].includes(report.priority),
  )

  const staleLocations = myLocations.filter((location) => isStale(location.lastUpdatedAt, 6))
  const totalCapacity = myLocations.reduce((total, item) => total + Number(item.capacity || 0), 0)
  const totalOccupied = myLocations.reduce((total, item) => total + Number(item.occupiedCount || 0), 0)
  const averageOccupancy = totalCapacity ? Math.round((totalOccupied / totalCapacity) * 100) : 0

  const firstName = user?.fullName?.split(' ')[0] || 'Petugas'

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Dashboard Petugas"
        title={`Selamat datang, ${firstName}`}
        description={`${formatDate(new Date(), { weekday: 'long' })} • Pantau lokasi tugas, perbarui kapasitas, dan tangani laporan yang ditugaskan.`}
        actions={
          <>
            <Button to="/officer/parking" variant="outline" icon="local_parking">
              Lokasi Saya
            </Button>
            <Button to="/officer/tasks" icon="assignment">
              Daftar Tugas
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Lokasi Ditugaskan" value={formatNumber(myLocations.length)} icon="local_parking" />
        <StatCard
          label="Tugas Aktif"
          value={formatNumber(activeTasks.length)}
          icon="assignment"
          tone={activeTasks.length ? 'warning' : 'neutral'}
          to="/officer/tasks"
        />
        <StatCard label="Tugas Selesai" value={formatNumber(completedTasks.length)} icon="task_alt" tone="success" to="/officer/history" />
        <StatCard
          label="Okupansi Rata-rata"
          value={`${averageOccupancy}%`}
          icon="speed"
          tone={averageOccupancy >= 90 ? 'error' : averageOccupancy >= 80 ? 'warning' : 'success'}
          hint={`${formatNumber(totalOccupied)} / ${formatNumber(totalCapacity)} slot`}
        />
      </div>

      {staleLocations.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning/30 bg-warning-container px-4 py-3">
          <div className="flex items-start gap-2.5">
            <Icon name="schedule" className="mt-0.5 text-title-md text-warning" />
            <div>
              <p className="font-label text-label-lg text-on-warning-container">
                {staleLocations.length} lokasi belum diperbarui lebih dari 6 jam
              </p>
              <p className="font-body text-body-sm text-on-warning-container">
                Data kapasitas yang lama dapat menyesatkan pengguna. Perbarui bila memungkinkan.
              </p>
            </div>
          </div>
          <Button to="/officer/parking" size="sm" variant="outline" icon="update">
            Perbarui
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <Card className="p-5">
            <CardHeader
              title="Tugas aktif"
              description="Laporan yang ditugaskan kepada Anda dan belum selesai."
              action={
                <Link to="/officer/tasks" className="font-label text-label-sm text-light-primary hover:underline">
                  Lihat semua
                </Link>
              }
            />
            {loadingReports ? (
              <LoadingState />
            ) : activeTasks.length === 0 ? (
              <EmptyState
                icon="task_alt"
                title="Tidak ada tugas aktif"
                description="Tugas baru dari admin akan muncul di sini beserta prioritasnya."
              />
            ) : (
              <ul className="mt-4 divide-y divide-light-outline-variant">
                {activeTasks.slice(0, 5).map((report) => (
                  <li key={report.id}>
                    <Link
                      to={`/officer/tasks/${report.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 transition-colors hover:bg-light-surface-container-low"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-mono-md text-light-primary">{report.ticketNumber}</span>
                          <Badge tone={PRIORITIES[report.priority]?.tone || 'neutral'}>
                            {PRIORITIES[report.priority]?.label || report.priority}
                          </Badge>
                        </div>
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

          <Card className="p-5">
            <CardHeader
              title="Lokasi tugas saya"
              description="Ringkasan kapasitas dan status lokasi yang Anda awasi."
              action={
                <Link to="/officer/parking" className="font-label text-label-sm text-light-primary hover:underline">
                  Kelola
                </Link>
              }
            />
            {loadingLocations ? (
              <LoadingState />
            ) : myLocations.length === 0 ? (
              <EmptyState
                icon="local_parking"
                title="Belum ada lokasi tugas"
                description="Hubungi administrator untuk penugasan lokasi parkir."
              />
            ) : (
              <ul className="mt-4 space-y-3">
                {myLocations.map((location) => (
                  <li key={location.id} className="rounded border border-light-outline-variant p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/officer/parking/${location.id}`}
                          className="font-title text-title-md text-light-on-surface hover:text-light-primary"
                        >
                          {location.name}
                        </Link>
                        <p className="font-body text-body-sm text-light-on-surface-variant">{location.areaName}</p>
                      </div>
                      <ParkingStatusBadge location={location} />
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <ProgressBar
                        value={occupancyPercent(location)}
                        tone={occupancyPercent(location) >= 100 ? 'error' : occupancyPercent(location) >= 80 ? 'warning' : 'success'}
                        className="flex-1"
                      />
                      <span className="font-mono text-mono-md tabular-nums text-light-on-surface">
                        {formatNumber(location.occupiedCount)}/{formatNumber(location.capacity)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Sisa {formatNumber(remainingSlots(location))} slot • Diperbarui {timeAgo(location.lastUpdatedAt)}
                      </p>
                      <Button to={`/officer/parking/${location.id}/update`} size="sm" variant="ghost" icon="edit">
                        Update
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <Card className="p-5">
            <CardHeader title="Pembaruan kapasitas terbaru" />
            {myUpdates.length === 0 ? (
              <p className="mt-3 font-body text-body-sm text-light-on-surface-variant">
                Belum ada pembaruan kapasitas dari lokasi Anda.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {myUpdates.map((update) => {
                  const location = locations.find((item) => item.id === update.parkingLocationId)
                  return (
                    <li key={update.id} className="border-b border-light-outline-variant pb-2.5 last:border-0 last:pb-0">
                      <p className="font-label text-label-sm text-light-on-surface">
                        {location?.name || 'Lokasi parkir'}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {formatNumber(update.previousCount)} → {formatNumber(update.newCount)} • {timeAgo(update.createdAt)}
                      </p>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <CardHeader
              title="Laporan prioritas tanpa petugas"
              description="Perlu perhatian admin atau petugas terdekat."
            />
            {unassignedPriority.length === 0 ? (
              <p className="mt-3 font-body text-body-sm text-light-on-surface-variant">
                Tidak ada laporan prioritas tinggi yang belum ditugaskan.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {unassignedPriority.slice(0, 4).map((report) => (
                  <li key={report.id} className="rounded border border-light-outline-variant p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-mono-md text-light-primary">{report.ticketNumber}</span>
                      <Badge tone={PRIORITIES[report.priority]?.tone}>{PRIORITIES[report.priority]?.label}</Badge>
                    </div>
                    <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                      {report.locationDescription}
                    </p>
                    <p className="font-body text-body-sm text-light-outline">{timeAgo(report.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <CardHeader title="Alur penanganan tugas" />
            <ol className="mt-3 space-y-2">
              {['ditugaskan', 'dalam_penanganan', 'selesai'].map((status, index) => {
                const meta = REPORT_STATUS[status]
                return (
                  <li key={status} className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-light-surface-container-low font-mono text-mono-md text-light-primary">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-label text-label-sm text-light-on-surface">{meta.label}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {status === 'ditugaskan' && 'Buka detail tugas lalu mulai penanganan.'}
                        {status === 'dalam_penanganan' && 'Catat tindakan yang dilakukan di lokasi.'}
                        {status === 'selesai' && 'Unggah bukti hasil dan tutup tugas.'}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ol>
            <p className="mt-3 font-body text-body-sm text-light-on-surface-variant">
              Setiap perubahan status dikirim sebagai notifikasi kepada pelapor.
            </p>
          </Card>

          <DataModeNotice />
        </aside>
      </div>

      <p className="text-center font-body text-body-sm text-light-outline">
        Data kapasitas diperbarui manual oleh petugas. Tidak ada klaim pemantauan real-time.
      </p>
    </div>
  )
}
