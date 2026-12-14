import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCollection, useDocument } from '../../hooks/useData'
import { DATA_SOURCE_LABEL } from '../../lib/constants'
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
import {
  Alert,
  Badge,
  Button,
  Card,
  DataModeNotice,
  EmptyState,
  Icon,
  InfoRow,
  LoadingState,
  PageHeader,
  ParkingStatusBadge,
  ProgressBar,
  SmartImage,
} from '../../components/ui'
import MapView from '../../components/map/MapView'
import { useAuth } from '../../context/AuthContext'

export default function ParkingDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { data: location, loading } = useDocument('parking_locations', id)
  const { data: events } = useCollection('events')
  const { data: features } = useCollection('campus_features')

  const relatedEvents = useMemo(
    () =>
      events.filter(
        (event) =>
          event.publicationStatus === 'published' &&
          event.eventStatus !== 'dibatalkan' &&
          (event.relatedParkingIds || []).includes(id),
      ),
    [events, id],
  )

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-page-margin py-16">
        <LoadingState />
      </div>
    )
  }

  if (!location) {
    return (
      <div className="mx-auto max-w-3xl px-page-margin py-20">
        <Card>
          <EmptyState
            icon="wrong_location"
            title="Lokasi parkir tidak ditemukan"
            description="Lokasi mungkin telah dihapus atau tautan tidak valid."
            action={<Button to="/parking" icon="arrow_back">Kembali ke Informasi Parkir</Button>}
          />
        </Card>
      </div>
    )
  }

  const status = getParkingStatus(location)
  const percent = occupancyPercent(location)
  const stale = isStale(location.lastUpdatedAt, 6)

  return (
    <div className="bg-light-surface-container-low pb-section">
      <div className="border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto max-w-7xl px-page-margin py-8">
          <PageHeader
            eyebrow="Detail Lokasi Parkir"
            title={location.name}
            description={location.areaName}
            breadcrumb={[
              { label: 'Beranda', to: '/' },
              { label: 'Informasi Parkir', to: '/parking' },
              { label: location.name },
            ]}
            actions={
              <>
                <ParkingStatusBadge location={location} />
                <Badge tone={location.verified ? 'success' : 'warning'} icon={location.verified ? 'verified' : 'pending'}>
                  {location.verified ? 'Teridentifikasi' : 'Perlu Verifikasi'}
                </Badge>
                <Button to={`/map`} variant="outline" icon="map">
                  Lihat di Peta
                </Button>
              </>
            }
          />
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-page-margin sm:py-8 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <Card className="overflow-hidden">
            <div className="relative h-52 w-full bg-light-surface-container sm:h-64 md:h-80">
              <SmartImage
                src={location.imageUrl}
                alt={`Area parkir ${location.name}`}
                className="h-full w-full object-cover"
                icon="local_parking"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-light-primary-container/80 to-transparent p-5 pt-16">
                <div className="flex flex-wrap items-center gap-2 text-light-on-primary">
                  <Badge tone="gold" icon={location.vehicleTypes.includes('mobil') ? 'directions_car' : 'two_wheeler'}>
                    {vehicleTypeLabel(location.vehicleTypes)}
                  </Badge>
                  <Badge tone={status.tone} icon={status.icon}>{status.label}</Badge>
                </div>
              </div>
            </div>

            <div className="p-6">
              <h2 className="font-headline text-headline-sm text-light-on-surface">Tentang lokasi</h2>
              <p className="mt-2 font-body text-body-md text-light-on-surface-variant text-pretty">
                {location.description || 'Deskripsi lokasi belum tersedia.'}
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-light-outline-variant pt-5 sm:grid-cols-2">
                <InfoRow icon="location_on" label="Area" value={location.areaName} />
                <InfoRow icon="schedule" label="Jam operasional" value={location.openingHours} />
                <InfoRow icon="two_wheeler" label="Jenis kendaraan" value={vehicleTypeLabel(location.vehicleTypes)} />
                <InfoRow icon="source" label="Sumber data" value={DATA_SOURCE_LABEL[location.dataSourceType] || location.dataSourceType} />
                {location.plusCode && (
                  <InfoRow icon="pin_drop" label="Plus Code" value={location.plusCode} />
                )}
                {location.verificationSource && (
                  <InfoRow icon="fact_check" label="Status verifikasi" value={location.verificationSource} />
                )}
              </div>

              <div className="mt-6">
                <h3 className="font-label text-label-lg text-light-on-surface">Fasilitas</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(location.facilities || []).length === 0 ? (
                    <span className="font-body text-body-sm text-light-on-surface-variant">Belum tersedia</span>
                  ) : (
                    location.facilities.map((facility) => (
                      <span key={facility} className="inline-flex items-center gap-1 rounded-full bg-light-surface-container-low px-3 py-1 font-body text-body-sm text-light-on-surface">
                        <Icon name="check" className="text-[1.1em] text-success" />
                        {facility}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant p-5">
              <div>
                <h2 className="font-headline text-headline-sm text-light-on-surface">Peta mini lokasi</h2>
                <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                  Koordinat demonstrasi — verifikasi lapangan diperlukan.
                </p>
              </div>
              <Link to="/map" className="font-label text-label-sm text-light-primary hover:underline">
                Buka peta lengkap
              </Link>
            </div>
            <MapView
              locations={[location]}
              features={features}
              selectedId={location.id}
              height={320}
              mobileHeight={240}
              zoom={17}
              rounded={false}
              showLegend={false}
            />
          </Card>

          {relatedEvents.length > 0 && (
            <Card className="p-6">
              <h2 className="font-headline text-headline-sm text-light-on-surface">Kegiatan terkait</h2>
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                Kegiatan berikut berpotensi meningkatkan kebutuhan parkir di sekitar lokasi ini.
              </p>
              <ul className="mt-4 divide-y divide-light-outline-variant">
                {relatedEvents.map((event) => (
                  <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <Link to={`/events/${event.id}`} className="font-title text-title-md text-light-on-surface hover:text-light-primary">
                        {event.name}
                      </Link>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {formatDateTime(event.startAt)} • {event.venue}
                      </p>
                    </div>
                    <Badge tone="warning">Estimasi {formatNumber(event.estimatedMotorcycles + event.estimatedCars)} kendaraan</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <Card className="p-5">
            <h2 className="font-headline text-headline-sm text-light-on-surface">Status kapasitas</h2>
            <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{status.description}</p>

            <div className="mt-4 rounded-md bg-light-surface-container-low p-4">
              <div className="flex items-end justify-between">
                <div>
                  <p className="font-body text-body-sm text-light-on-surface-variant">Terisi</p>
                  <p className="font-headline text-headline-lg tabular-nums text-light-primary">
                    {formatNumber(location.occupiedCount)}
                  </p>
                </div>
                <p className="font-body text-body-md tabular-nums text-light-on-surface-variant">
                  dari {formatNumber(location.capacity)} slot
                </p>
              </div>
              <ProgressBar
                value={percent}
                tone={status.tone === 'error' ? 'error' : status.tone === 'warning' ? 'warning' : 'success'}
                className="mt-3"
                showLabel
              />
              <div className="mt-3 flex items-center justify-between border-t border-light-outline-variant pt-3">
                <span className="font-body text-body-sm text-light-on-surface-variant">Sisa kapasitas</span>
                <span className={`font-headline text-headline-md tabular-nums ${status.tone === 'error' ? 'text-light-error' : 'text-success'}`}>
                  {formatNumber(remainingSlots(location))} slot
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded border border-light-outline-variant p-3">
              <Icon name="schedule" className="mt-0.5 text-title-md text-light-primary" />
              <div>
                <p className="font-label text-label-sm text-light-on-surface">Pembaruan terakhir</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {formatDateTime(location.lastUpdatedAt)} ({timeAgo(location.lastUpdatedAt)})
                </p>
              </div>
            </div>

            {stale && (
              <Alert tone="warning" title="Data mungkin sudah kedaluwarsa" className="mt-3">
                Pembaruan terakhir lebih dari 6 jam lalu. Kondisi lapangan dapat berbeda.
              </Alert>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="font-headline text-headline-sm text-light-on-surface">Ada kendala di lokasi ini?</h2>
            <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
              Laporkan parkir liar, kerusakan fasilitas, atau jalur darurat terhalang agar dapat
              ditindaklanjuti petugas.
            </p>
            <Button
              to={user ? `/dashboard/reports/create?parking=${location.id}` : '/login?redirect=/dashboard/reports/create'}
              className="mt-4 w-full"
              icon="report_problem"
            >
              Buat Laporan
            </Button>
            {!user && (
              <p className="mt-2 text-center font-body text-body-sm text-light-on-surface-variant">
                Anda perlu masuk untuk mengirim laporan.
              </p>
            )}
          </Card>

          <DataModeNotice />
        </aside>
      </div>
    </div>
  )
}
