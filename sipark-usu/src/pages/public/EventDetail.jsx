import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCollection, useDocument } from '../../hooks/useData'
import { formatDate, formatDateTime, formatNumber, relativeEventImpact } from '../../lib/utils'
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
  SmartImage,
} from '../../components/ui'
import MapView from '../../components/map/MapView'

export default function EventDetail() {
  const { id } = useParams()
  const { data: event, loading } = useDocument('events', id)
  const { data: locations } = useCollection('parking_locations')
  const { data: temporaryParking } = useCollection('temporary_parking')
  const { data: features } = useCollection('campus_features')
  const { data: announcements } = useCollection('announcements')

  const relatedParking = useMemo(
    () => locations.filter((location) => (event?.relatedParkingIds || []).includes(location.id)),
    [locations, event],
  )
  const relatedTemporary = useMemo(
    () => temporaryParking.filter((area) => area.eventId === id),
    [temporaryParking, id],
  )
  const relatedAnnouncements = useMemo(
    () => announcements.filter((item) => item.publicationStatus === 'published' && item.category === 'Kegiatan'),
    [announcements],
  )

  if (loading) {
    return <div className="mx-auto max-w-7xl px-page-margin py-16"><LoadingState /></div>
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-page-margin py-20">
        <Card>
          <EmptyState
            icon="event_busy"
            title="Kegiatan tidak ditemukan"
            description="Kegiatan mungkin telah dihapus atau tautan tidak valid."
            action={<Button to="/events" icon="arrow_back">Kembali ke Agenda</Button>}
          />
        </Card>
      </div>
    )
  }

  const impact = relativeEventImpact(event)
  const cancelled = event.eventStatus === 'dibatalkan'

  return (
    <div className="bg-light-surface-container-low pb-section">
      <div className="relative overflow-hidden bg-light-primary-container">
        <SmartImage src={event.bannerUrl} alt={event.name} className="absolute inset-0 h-full w-full object-cover" icon="event" />
        <div className="absolute inset-0 bg-gradient-to-r from-light-primary-container/95 via-light-primary-container/80 to-light-primary-container/40" />
        <div className="relative mx-auto max-w-7xl px-page-margin py-12">
          <nav className="mb-4 flex flex-wrap items-center gap-1.5 font-body text-body-sm text-light-on-primary-container">
            <Link to="/" className="hover:text-light-on-primary">Beranda</Link>
            <Icon name="chevron_right" className="text-[1em]" />
            <Link to="/events" className="hover:text-light-on-primary">Agenda Kegiatan</Link>
            <Icon name="chevron_right" className="text-[1em]" />
            <span className="text-light-on-primary">{event.name}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="gold">{event.category}</Badge>
            <Badge tone={impact.tone}>{impact.label}</Badge>
            {cancelled && <Badge tone="error">Dibatalkan</Badge>}
          </div>
          <h1 className="mt-3 max-w-3xl font-headline text-headline-lg-mobile text-light-on-primary text-balance md:text-headline-lg">
            {event.name}
          </h1>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 font-body text-body-md text-light-on-primary-container">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="event" className="text-title-md text-gold-accent" />
              {formatDate(event.startAt)} – {formatDate(event.endAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="schedule" className="text-title-md text-gold-accent" />
              {new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' }).format(new Date(event.startAt))} WIB
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="location_on" className="text-title-md text-gold-accent" />
              {event.venue}
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-page-margin py-8 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          {cancelled && (
            <Alert tone="error" title="Kegiatan dibatalkan">
              Kegiatan ini telah dibatalkan. Area parkir sementara terkait tidak ditampilkan sebagai
              area operasional aktif.
            </Alert>
          )}

          <Card className="p-6">
            <h2 className="font-headline text-headline-sm text-light-on-surface">Tentang kegiatan</h2>
            <p className="mt-2 font-body text-body-md text-light-on-surface-variant text-pretty">{event.description}</p>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-light-outline-variant pt-5 sm:grid-cols-2">
              <InfoRow icon="groups" label="Estimasi peserta" value={`${formatNumber(event.estimatedAttendees)} orang`} />
              <InfoRow icon="two_wheeler" label="Estimasi motor" value={`${formatNumber(event.estimatedMotorcycles)} unit`} />
              <InfoRow icon="directions_car" label="Estimasi mobil" value={`${formatNumber(event.estimatedCars)} unit`} />
              <InfoRow icon="event" label="Status kegiatan" value={event.eventStatus.replace('_', ' ')} />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-headline-sm text-light-on-surface">Parkir terkait</h2>
              <Badge tone="info">{relatedParking.length} lokasi</Badge>
            </div>
            <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
              Lokasi parkir reguler yang direkomendasikan untuk kegiatan ini.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {relatedParking.map((location) => (
                <Link
                  key={location.id}
                  to={`/parking/${location.id}`}
                  className="rounded-md border border-light-outline-variant p-4 transition-colors hover:border-light-primary hover:bg-light-surface-container-low"
                >
                  <p className="font-title text-title-md text-light-on-surface">{location.name}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{location.areaName}</p>
                  <p className="mt-1 font-body text-body-sm tabular-nums text-light-primary">
                    Kapasitas {formatNumber(location.capacity)} slot
                  </p>
                </Link>
              ))}
              {relatedParking.length === 0 && (
                <p className="font-body text-body-sm text-light-on-surface-variant">Belum ada lokasi terkait.</p>
              )}
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="font-headline text-headline-sm text-light-on-surface">Parkir sementara</h2>
            <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
              Area tambahan yang dibuka pada periode kegiatan. Status mengikuti jadwal operasional.
            </p>
            <div className="mt-4 flex flex-col gap-3">
              {relatedTemporary.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">Belum ada area parkir sementara.</p>
              ) : (
                relatedTemporary.map((area) => (
                  <div key={area.id} className="rounded-md border border-light-outline-variant p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-title text-title-md text-light-on-surface">{area.name}</p>
                      <Badge tone={cancelled ? 'neutral' : area.operationalStatus === 'aktif' ? 'gold' : 'info'}>
                        {cancelled ? 'Tidak aktif' : area.operationalStatus === 'aktif' ? 'Aktif' : area.operationalStatus === 'akan_datang' ? 'Akan datang' : 'Selesai'}
                      </Badge>
                    </div>
                    <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{area.description}</p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-body text-body-sm text-light-on-surface-variant">
                      <span className="tabular-nums">Motor: {formatNumber(area.motorcycleCapacity)}</span>
                      <span className="tabular-nums">Mobil: {formatNumber(area.carCapacity)}</span>
                      <span>{formatDateTime(area.operationalStart)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-light-outline-variant p-5">
              <h2 className="font-headline text-headline-sm text-light-on-surface">Lokasi kegiatan</h2>
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{event.venue}</p>
            </div>
            <MapView
              locations={relatedParking}
              features={features}
              temporaryParking={relatedTemporary}
              height={320}
              zoom={16}
              rounded={false}
              showLegend={false}
            />
          </Card>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <Card className="p-5">
            <h2 className="font-headline text-headline-sm text-light-on-surface">Dampak parkir</h2>
            <div className="mt-3 rounded-md bg-light-surface-container-low p-4">
              <p className="font-body text-body-sm text-light-on-surface-variant">Perkiraan total kendaraan</p>
              <p className="font-headline text-headline-lg tabular-nums text-light-primary">
                {formatNumber(event.estimatedMotorcycles + event.estimatedCars)}
              </p>
              <div className="mt-2 flex items-center justify-between border-t border-light-outline-variant pt-2 font-body text-body-sm">
                <span className="text-light-on-surface-variant">Motor</span>
                <span className="tabular-nums text-light-on-surface">{formatNumber(event.estimatedMotorcycles)}</span>
              </div>
              <div className="mt-1 flex items-center justify-between font-body text-body-sm">
                <span className="text-light-on-surface-variant">Mobil</span>
                <span className="tabular-nums text-light-on-surface">{formatNumber(event.estimatedCars)}</span>
              </div>
            </div>
            <Alert tone="warning" className="mt-3">
              Estimasi bersifat perencanaan dan bukan jaminan ketersediaan slot.
            </Alert>
          </Card>

          {relatedAnnouncements.length > 0 && (
            <Card className="p-5">
              <h2 className="font-headline text-headline-sm text-light-on-surface">Pengumuman terkait</h2>
              <ul className="mt-3 space-y-3">
                {relatedAnnouncements.slice(0, 2).map((item) => (
                  <li key={item.id}>
                    <Link to={`/announcements/${item.id}`} className="font-label text-label-sm text-light-primary hover:underline">
                      {item.title}
                    </Link>
                    <p className="font-body text-body-sm text-light-on-surface-variant">{formatDate(item.startAt)}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card className="p-5">
            <h2 className="font-headline text-headline-sm text-light-on-surface">Perlu bantuan?</h2>
            <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
              Laporkan kendala parkir selama kegiatan berlangsung.
            </p>
            <Button to="/report" variant="outline" className="mt-3 w-full" icon="report_problem">
              Pusat Pelaporan
            </Button>
          </Card>

          <DataModeNotice />
        </aside>
      </div>
    </div>
  )
}
