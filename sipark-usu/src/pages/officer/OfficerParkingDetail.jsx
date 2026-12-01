import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCollection, useDocument } from '../../hooks/useData'
import { DATA_SOURCE_LABEL, REPORT_CATEGORY_LABEL } from '../../lib/constants'
import {
  formatDateTime,
  formatNumber,
  getParkingStatus,
  isStale,
  occupancyPercent,
  remainingSlots,
  timeAgo,
  vehicleTypeLabel,
} from '../../lib/utils'
import MapView from '../../components/map/MapView'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  DataModeNotice,
  EmptyState,
  Icon,
  InfoRow,
  LoadingState,
  PageHeader,
  ParkingStatusBadge,
  ProgressBar,
  ReportStatusBadge,
} from '../../components/ui'

const CONDITION_LABEL = {
  normal: { label: 'Normal', tone: 'success' },
  padat: { label: 'Padat', tone: 'warning' },
  penuh: { label: 'Penuh', tone: 'error' },
  tutup: { label: 'Tutup', tone: 'neutral' },
}

export default function OfficerParkingDetail() {
  const { id } = useParams()
  const { data: location, loading } = useDocument('parking_locations', id)
  const { data: updates } = useCollection('parking_updates', {
    filter: (item) => item.parkingLocationId === id,
  })
  const { data: reports } = useCollection('reports', {
    filter: (item) => item.parkingLocationId === id,
  })

  const sortedUpdates = useMemo(
    () => [...updates].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [updates],
  )

  const activeReports = reports.filter((report) => !['selesai', 'ditolak'].includes(report.status))
  const status = location ? getParkingStatus(location) : null
  const stale = location ? isStale(location.lastUpdatedAt, 6) : false

  if (loading) {
    return <Card><LoadingState label="Memuat detail lokasi…" /></Card>
  }

  if (!location) {
    return (
      <Card>
        <EmptyState
          icon="wrong_location"
          title="Lokasi tidak ditemukan"
          description="Lokasi parkir mungkin telah dihapus atau tautan tidak valid."
          action={<Button to="/officer/parking" icon="arrow_back">Kembali ke Lokasi Saya</Button>}
        />
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Detail Lokasi"
        title={location.name}
        description={location.description}
        breadcrumb={[
          { label: 'Dashboard Petugas', to: '/officer/dashboard' },
          { label: 'Lokasi Parkir', to: '/officer/parking' },
          { label: location.name },
        ]}
        actions={
          <>
            <Button to="/officer/parking" variant="outline" icon="arrow_back">
              Kembali
            </Button>
            <Button to={`/officer/parking/${location.id}/update`} icon="edit">
              Perbarui Kapasitas
            </Button>
          </>
        }
      />

      {stale && (
        <Alert tone="warning" title="Data kapasitas perlu diperbarui">
          Pembaruan terakhir {timeAgo(location.lastUpdatedAt)}. Perbarui kapasitas agar pengguna
          melihat kondisi terkini.
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-body text-body-sm text-light-on-surface-variant">Status lokasi</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <ParkingStatusBadge location={location} />
                  <Badge tone="neutral" icon="database">{DATA_SOURCE_LABEL[location.dataSourceType] || 'Pembaruan manual'}</Badge>
                </div>
                <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{status?.description}</p>
              </div>
              <div className="text-right">
                <p className="font-body text-body-sm text-light-on-surface-variant">Pembaruan terakhir</p>
                <p className="font-body text-body-md text-light-on-surface">{formatDateTime(location.lastUpdatedAt)}</p>
                <p className="font-body text-body-sm text-light-outline">{timeAgo(location.lastUpdatedAt)}</p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-light-outline-variant pt-4 sm:grid-cols-4">
              {[
                ['Kapasitas', formatNumber(location.capacity), 'grid_view'],
                ['Terisi', formatNumber(location.occupiedCount), 'directions_car'],
                ['Sisa Slot', formatNumber(remainingSlots(location)), 'ev_station'],
                ['Okupansi', `${occupancyPercent(location)}%`, 'speed'],
              ].map(([label, value, icon]) => (
                <div key={label} className="rounded border border-light-outline-variant bg-light-surface-container-low p-3">
                  <div className="flex items-center gap-1.5 text-light-on-surface-variant">
                    <Icon name={icon} className="text-body-md" />
                    <span className="font-body text-body-sm">{label}</span>
                  </div>
                  <p className="mt-1 font-headline text-headline-md tabular-nums text-light-primary">{value}</p>
                </div>
              ))}
            </div>

            <div className="mt-4">
              <ProgressBar
                value={occupancyPercent(location)}
                tone={occupancyPercent(location) >= 100 ? 'error' : occupancyPercent(location) >= 80 ? 'warning' : 'success'}
                showLabel
              />
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-light-outline-variant pt-4 sm:grid-cols-2">
              <InfoRow label="Area" icon="place" value={location.areaName} />
              <InfoRow label="Jenis kendaraan" icon="two_wheeler" value={vehicleTypeLabel(location.vehicleTypes)} />
              <InfoRow label="Jam operasional" icon="schedule" value={location.openingHours} />
              <InfoRow label="Status operasional" icon="power_settings_new" value={location.operationalStatus === 'aktif' ? 'Beroperasi' : 'Tidak beroperasi'} />
            </dl>

            {location.facilities?.length > 0 && (
              <div className="mt-4 border-t border-light-outline-variant pt-4">
                <p className="font-body text-body-sm text-light-on-surface-variant">Fasilitas</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {location.facilities.map((facility) => (
                    <Badge key={facility} tone="neutral" icon="check">{facility}</Badge>
                  ))}
                </div>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <CardHeader
              title="Riwayat pembaruan kapasitas"
              description="Catatan pembaruan manual yang tercatat pada sistem."
            />
            {sortedUpdates.length === 0 ? (
              <p className="mt-3 font-body text-body-sm text-light-on-surface-variant">
                Belum ada riwayat pembaruan untuk lokasi ini.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left">
                  <thead>
                    <tr>
                      <th className="border-b border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-label text-label-sm uppercase text-light-on-surface-variant">Waktu</th>
                      <th className="border-b border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-label text-label-sm uppercase text-light-on-surface-variant">Petugas</th>
                      <th className="border-b border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-label text-label-sm uppercase text-light-on-surface-variant">Perubahan</th>
                      <th className="border-b border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-label text-label-sm uppercase text-light-on-surface-variant">Kondisi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedUpdates.map((update) => {
                      const condition = CONDITION_LABEL[update.condition] || CONDITION_LABEL.normal
                      return (
                        <tr key={update.id}>
                          <td className="border-b border-light-outline-variant px-3 py-2.5 font-body text-body-sm">
                            {formatDateTime(update.createdAt)}
                          </td>
                          <td className="border-b border-light-outline-variant px-3 py-2.5 font-body text-body-sm">
                            {update.officerName}
                          </td>
                          <td className="border-b border-light-outline-variant px-3 py-2.5 font-mono text-mono-md tabular-nums">
                            {formatNumber(update.previousCount)} → {formatNumber(update.newCount)}
                          </td>
                          <td className="border-b border-light-outline-variant px-3 py-2.5">
                            <Badge tone={condition.tone}>{condition.label}</Badge>
                            {update.notes && (
                              <p className="mt-0.5 font-body text-body-sm text-light-on-surface-variant">{update.notes}</p>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <Card className="overflow-hidden">
            <MapView
              locations={[location]}
              selectedId={location.id}
              height={260}
              zoom={17}
              showLegend={false}
              rounded={false}
              linkBase="/parking"
            />
            <div className="p-4">
              <InfoRow
                label="Koordinat"
                icon="my_location"
                value={location.geometry ? `${location.geometry.lat.toFixed(5)}, ${location.geometry.lng.toFixed(5)}` : 'Belum tersedia'}
              />
            </div>
          </Card>

          <Card className="p-5">
            <CardHeader
              title="Laporan terkait lokasi"
              description={`${activeReports.length} laporan aktif.`}
            />
            {reports.length === 0 ? (
              <p className="mt-3 font-body text-body-sm text-light-on-surface-variant">
                Belum ada laporan yang terkait lokasi ini.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {reports.slice(0, 5).map((report) => (
                  <li key={report.id} className="rounded border border-light-outline-variant p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-mono-md text-light-primary">{report.ticketNumber}</span>
                      <ReportStatusBadge status={report.status} />
                    </div>
                    <p className="mt-0.5 font-body text-body-sm text-light-on-surface-variant">
                      {REPORT_CATEGORY_LABEL[report.category] || report.category} • {timeAgo(report.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <Button to="/officer/tasks" variant="outline" size="sm" className="mt-3 w-full" icon="assignment">
              Lihat Daftar Tugas
            </Button>
          </Card>

          <Card className="p-5">
            <CardHeader title="Catatan pengawasan" />
            <p className="mt-2 font-body text-body-sm text-light-on-surface-variant">
              Perbarui kapasitas setelah melakukan pengamatan langsung. Jika area penuh, arahkan
              pengendara ke lokasi terdekat dan catat tindakan pada laporan terkait.
            </p>
            <Link to={`/officer/parking/${location.id}/update`} className="mt-3 inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline">
              <Icon name="edit" className="text-[1.1em]" />
              Perbarui kapasitas sekarang
            </Link>
          </Card>

          <DataModeNotice />
        </aside>
      </div>
    </div>
  )
}
