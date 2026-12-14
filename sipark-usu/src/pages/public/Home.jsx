import { Link } from 'react-router-dom'
import { useCollection } from '../../hooks/useData'
import {
  formatDate,
  formatNumber,
  getParkingStatus,
  occupancyPercent,
  remainingSlots,
  relativeEventImpact,
  sumBy,
} from '../../lib/utils'
import { Badge, Button, Card, Icon, LoadingState, ParkingStatusBadge, SmartImage } from '../../components/ui'
import MapView from '../../components/map/MapView'

const CAMPUS_IMAGE = '/background_beranda.jpeg'
const STUDENT_IMAGE =
  'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&q=60'

function SectionHeading({ eyebrow, title, action }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <span className="font-label text-label-sm uppercase tracking-wider text-light-primary">{eyebrow}</span>
        <h2 className="mt-1 font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">{title}</h2>
      </div>
      {action}
    </div>
  )
}

export default function Home() {
  const { data: locations, loading: loadingLocations } = useCollection('parking_locations')
  const { data: events } = useCollection('events')
  const { data: articles } = useCollection('articles')
  const { data: features } = useCollection('campus_features')

  const publishedEvents = events
    .filter((event) => event.publicationStatus === 'published' && event.eventStatus === 'akan_datang')
    .sort((a, b) => new Date(a.startAt) - new Date(b.startAt))
  const publishedArticles = articles.filter((article) => article.publicationStatus === 'published')

  const totalCapacity = sumBy(locations, (item) => item.capacity)
  const totalOccupied = sumBy(locations, (item) => item.occupiedCount)
  const totalAvailable = Math.max(0, totalCapacity - totalOccupied)
  const activeLocations = locations.filter((item) => item.operationalStatus === 'aktif')

  const popular = [...locations]
    .filter((item) => item.operationalStatus === 'aktif')
    .sort((a, b) => occupancyPercent(b) - occupancyPercent(a))
    .slice(0, 4)

  const latestUpdate = locations
    .map((item) => item.lastUpdatedAt)
    .filter(Boolean)
    .sort()
    .pop()

  return (
    <div>
      {/* Hero */}
      <section className="relative flex min-h-[420px] items-center overflow-hidden bg-light-primary-container sm:min-h-[520px]">
        <SmartImage
          src={CAMPUS_IMAGE}
          alt="Suasana kampus Universitas Sumatera Utara"
          className="absolute inset-0 h-full w-full object-cover"
          icon="school"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-light-primary-container/95 via-light-primary-container/80 to-light-primary-container/30" />
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-12 pb-16 sm:px-page-margin sm:py-16 sm:pb-24">
          <div className="flex max-w-2xl flex-col gap-5">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-gold-accent/40 bg-light-primary-container/60 px-3 py-1 font-label text-label-sm uppercase tracking-wider text-gold-accent">
              <Icon name="verified" className="text-[1em]" />
              Sistem Informasi Parkir Kampus
            </span>
            <h1 className="font-display text-display-lg-mobile text-light-on-primary text-balance md:text-display-lg">
              Parkir Kampus Tertib, <span className="text-gold-accent">Akses Mudah</span>
            </h1>
            <p className="max-w-xl font-body text-body-lg text-light-on-primary-container text-pretty">
              Pantau ketersediaan slot, jelajahi peta digital kampus, dan laporkan kendala parkir
              secara terpadu di Universitas Sumatera Utara.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Button to="/map" variant="gold" size="lg" iconRight="arrow_forward">
                Lihat Peta Parkir
              </Button>
              <Button
                to="/parking"
                size="lg"
                className="border border-light-on-primary/50 bg-light-primary-container/70 text-light-on-primary hover:bg-light-primary-container"
              >
                Informasi Parkir
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Summary strip */}
      <section aria-label="Ringkasan kapasitas parkir" className="relative z-20 mx-auto -mt-6 max-w-7xl px-4 sm:-mt-12 sm:px-page-margin">
        <Card className="grid grid-cols-1 divide-y divide-light-outline-variant shadow-md sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
          {[
            { icon: 'pin_drop', value: `${formatNumber(activeLocations.length)} Lokasi`, label: 'Lokasi Parkir Aktif' },
            { icon: 'directions_car', value: `${formatNumber(totalCapacity)} Slot`, label: 'Total Kapasitas' },
            { icon: 'two_wheeler', value: `${formatNumber(totalOccupied)} Unit`, label: 'Kendaraan Terisi' },
            {
              icon: 'check_circle',
              value: `${formatNumber(totalAvailable)} Slot`,
              label: 'Kapasitas Tersedia',
              tone: 'success',
            },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-4 p-6">
              <div
                className={
                  item.tone === 'success'
                    ? 'flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-success-container text-on-success-container'
                    : 'flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-light-surface-container-low text-light-primary'
                }
              >
                <Icon name={item.icon} className="text-headline-md" />
              </div>
              <div>
                <p
                  className={
                    item.tone === 'success'
                      ? 'font-headline text-headline-md tabular-nums text-success'
                      : 'font-headline text-headline-md tabular-nums text-light-primary'
                  }
                >
                  {loadingLocations ? '…' : item.value}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">{item.label}</p>
              </div>
            </div>
          ))}
        </Card>
        <p className="mt-2 text-right font-body text-body-sm text-light-on-surface-variant">
          Data demonstrasi • Pembaruan terakhir {latestUpdate ? formatDate(latestUpdate, { day: 'numeric', month: 'short' }) : 'belum tersedia'}
        </p>
      </section>

      {/* Map preview */}
      <section id="peta-kampus" className="bg-light-surface py-section">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-page-margin lg:grid-cols-12">
          <div className="lg:col-span-6">
            <MapView
              locations={locations}
              features={features}
              height={380}
              zoom={15}
              showLegend
              className="shadow-card"
            />
          </div>
          <div className="flex flex-col gap-5 lg:col-span-6">
            <div>
              <span className="font-label text-label-sm uppercase tracking-wider text-light-primary">Peta Digital Kampus</span>
              <h2 className="mt-1 font-headline text-headline-lg-mobile text-light-on-surface text-balance md:text-headline-lg">
                Peta Kampus Universitas Sumatera Utara
              </h2>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Temukan titik lokasi parkir motor dan mobil terdekat dari gedung tujuan Anda, lengkap
              dengan gerbang akses masuk, fasilitas umum, dan area parkir sementara saat acara besar
              berlangsung.
            </p>
            <div className="grid grid-cols-2 gap-4 border-y border-light-outline-variant py-3 sm:grid-cols-4">
              {[
                [locations.length, 'Marker Parkir'],
                [features.filter((f) => f.featureType === 'gedung').length, 'Gedung'],
                [features.filter((f) => f.featureType === 'gerbang').length, 'Gerbang'],
                [features.filter((f) => f.featureType === 'fasilitas').length, 'Fasilitas'],
              ].map(([value, label]) => (
                <div key={label}>
                  <p className="font-headline text-headline-md tabular-nums text-light-primary">{value}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{label}</p>
                </div>
              ))}
            </div>
            <div>
              <Button to="/map" iconRight="arrow_forward">
                Buka Peta Lengkap
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Quick access */}
      <section className="bg-light-surface-container-low py-section">
        <div className="mx-auto max-w-7xl px-page-margin">
          <SectionHeading eyebrow="Akses Cepat Layanan" title="Pantau. Navigasi. Laporkan." />
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-8">
              {[
                { to: '/parking', icon: 'search', title: 'Cari Lokasi Parkir', text: 'Filter lokasi berdasarkan jenis kendaraan dan ketersediaan.' },
                { to: '/map', icon: 'map', title: 'Lihat Peta Kampus', text: 'Jelajahi rute gerbang masuk dan zona parkir terdekat.' },
                { to: '/report', icon: 'report_problem', title: 'Laporkan Masalah', text: 'Kirim laporan parkir liar, kerusakan, atau akses terhalang.' },
                { to: '/events', icon: 'calendar_month', title: 'Lihat Agenda Kampus', text: 'Cek kegiatan besar yang memengaruhi kapasitas parkir.' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex h-full flex-col items-center gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-6 text-center transition-all duration-state-change hover:-translate-y-0.5 hover:border-light-primary"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-light-surface-container-low text-light-primary">
                    <Icon name={item.icon} className="text-headline-md" />
                  </div>
                  <h3 className="font-title text-title-md text-light-on-surface">{item.title}</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{item.text}</p>
                </Link>
              ))}
            </div>
            <div className="flex flex-col items-center lg:col-span-4">
              <div className="relative h-48 w-48 overflow-hidden rounded-full border-4 border-light-surface shadow-md sm:h-64 sm:w-64">
                <SmartImage
                  src={STUDENT_IMAGE}
                  alt="Aktivitas mahasiswa di kampus USU"
                  className="h-full w-full object-cover"
                  icon="groups"
                />
              </div>
              <div className="relative z-10 -mt-6 rounded-md bg-light-primary px-6 py-3 text-center text-light-on-primary shadow-md">
                <p className="font-headline text-title-md">Kampus Tertib</p>
                <p className="font-body text-body-sm text-light-on-primary-container">Aman • Nyaman • Terpantau</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular parking */}
      <section id="informasi-parkir" className="bg-light-surface py-section">
        <div className="mx-auto max-w-7xl px-page-margin">
          <SectionHeading
            eyebrow="Ketersediaan Saat Ini"
            title="Lokasi Parkir Populer"
            action={
              <Button to="/parking" variant="outline" iconRight="arrow_forward">
                Lihat Semua Lokasi
              </Button>
            }
          />

          {loadingLocations ? (
            <LoadingState />
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {popular.map((location) => {
                const status = getParkingStatus(location)
                return (
                  <Link
                    key={location.id}
                    to={`/parking/${location.id}`}
                    className="group flex h-full flex-col overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-sm transition-all duration-state-change hover:-translate-y-0.5 hover:shadow-card"
                  >
                    <div className="relative h-44 w-full bg-light-surface-container">
                      <SmartImage
                        src={location.imageUrl}
                        alt={location.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        icon="local_parking"
                      />
                      <div className="absolute -bottom-5 left-5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-light-surface bg-light-primary text-light-on-primary">
                        <Icon name={location.vehicleTypes.includes('mobil') ? 'directions_car' : 'two_wheeler'} className="text-title-md" />
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col justify-between gap-3 p-5 pt-7">
                      <div>
                        <div className="mb-1 flex items-start justify-between gap-2">
                          <h3 className="font-title text-title-md text-light-on-surface">{location.name}</h3>
                          <ParkingStatusBadge location={location} />
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {location.vehicleTypes.includes('motor') && location.vehicleTypes.includes('mobil')
                            ? 'Motor & Mobil'
                            : location.vehicleTypes.includes('motor')
                              ? 'Khusus Motor'
                              : 'Khusus Mobil'}
                        </p>
                      </div>
                      <div className="flex items-center justify-between border-t border-light-outline-variant pt-3 font-body text-body-sm">
                        <span className="tabular-nums text-light-on-surface-variant">Kapasitas: {formatNumber(location.capacity)}</span>
                        <span
                          className={`font-semibold tabular-nums ${
                            status.label === 'Penuh'
                              ? 'text-light-error'
                              : status.label === 'Padat'
                                ? 'text-warning'
                                : 'text-success'
                          }`}
                        >
                          Sisa: {formatNumber(remainingSlots(location))} slot
                        </span>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* Upcoming events */}
      <section id="agenda" className="bg-light-surface-container-low py-section">
        <div className="mx-auto max-w-7xl px-page-margin">
          <SectionHeading
            eyebrow="Agenda Kampus"
            title="Kegiatan Kampus Mendatang"
            action={
              <Button to="/events" variant="outline" iconRight="arrow_forward">
                Lihat Semua Agenda
              </Button>
            }
          />
          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
            {publishedEvents.slice(0, 3).map((event) => {
              const impact = relativeEventImpact(event)
              return (
                <article
                  key={event.id}
                  className="flex h-full flex-col justify-between overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-lowest"
                >
                  <div>
                    <SmartImage src={event.bannerUrl} alt={event.name} className="h-44 w-full object-cover" icon="event" />
                    <div className="flex flex-col gap-2 p-5">
                      <div className="flex items-center gap-2 font-body text-body-sm font-medium text-light-primary">
                        <Icon name="event" className="text-body-md" />
                        <span className="tabular-nums">
                          {formatDate(event.startAt, { day: 'numeric', month: 'short', year: 'numeric' })} •{' '}
                          {new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' }).format(new Date(event.startAt))} WIB
                        </span>
                      </div>
                      <h3 className="font-title text-title-md text-light-on-surface">{event.name}</h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {event.venue} • Estimasi {formatNumber(event.estimatedMotorcycles + event.estimatedCars)} kendaraan.
                      </p>
                    </div>
                  </div>
                  <footer className="flex items-center justify-between border-t border-light-outline-variant px-5 py-3">
                    <Badge tone={impact.tone}>{impact.label}</Badge>
                    <Link to={`/events/${event.id}`} className="font-label text-label-lg text-light-primary hover:underline">
                      Detail
                    </Link>
                  </footer>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-light-surface py-section">
        <div className="mx-auto max-w-7xl px-page-margin">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-primary">Cara Penggunaan</span>
            <h2 className="mt-1 font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
              Cara Menggunakan SIPARK USU
            </h2>
          </div>
          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
            {[
              { icon: 'explore', title: '1. Cari Parkir', text: 'Buka halaman Informasi Parkir atau Peta Kampus untuk melihat lokasi parkir motor dan mobil terdekat dari fakultas tujuan Anda.' },
              { icon: 'monitoring', title: '2. Pantau Informasi', text: 'Periksa status kepadatan yang diperbarui petugas lapangan serta pengumuman parkir sementara saat ada agenda kampus.' },
              { icon: 'campaign', title: '3. Laporkan Masalah', text: 'Masuk dengan akun sivitas akademika untuk mengirim laporan kendala parkir beserta foto bukti dan pantau progresnya.' },
            ].map((item) => (
              <div key={item.title} className="flex h-full flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-low p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-light-primary text-light-on-primary">
                  <Icon name={item.icon} className="text-title-md" />
                </div>
                <h3 className="font-title text-title-md text-light-on-surface">{item.title}</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Latest education */}
      <section id="edukasi" className="bg-light-surface-container-low py-section">
        <div className="mx-auto max-w-7xl px-page-margin">
          <SectionHeading
            eyebrow="Edukasi & Tata Tertib"
            title="Artikel Edukasi Terbaru"
            action={
              <Link to="/education" className="inline-flex items-center gap-1 font-label text-label-lg text-light-primary hover:underline">
                Semua Artikel Edukasi
                <Icon name="arrow_forward" className="text-title-md" />
              </Link>
            }
          />
          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
            {publishedArticles.slice(0, 3).map((article) => (
              <Link
                key={article.id}
                to={`/education/${article.slug}`}
                className="flex h-full flex-col overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-lowest transition-all duration-state-change hover:-translate-y-0.5 hover:shadow-card"
              >
                <SmartImage src={article.coverImageUrl} alt={article.title} className="h-44 w-full object-cover" icon="menu_book" />
                <div className="flex flex-1 flex-col gap-2 p-5">
                  <Badge tone="gold">{article.category}</Badge>
                  <h3 className="font-title text-title-md text-light-on-surface">{article.title}</h3>
                  <p className="line-clamp-2 font-body text-body-sm text-light-on-surface-variant">{article.summary}</p>
                  <p className="mt-auto pt-2 font-body text-body-sm text-light-outline">
                    {formatDate(article.publishedAt)} • {article.readMinutes} menit baca
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-light-surface py-section">
        <div className="mx-auto max-w-7xl px-page-margin">
          <div className="flex flex-col items-start justify-between gap-6 rounded-lg bg-light-primary p-8 text-light-on-primary md:flex-row md:items-center md:p-10">
            <div className="max-w-2xl">
              <span className="font-label text-label-sm uppercase tracking-wider text-gold-accent">Pusat Pelaporan</span>
              <h2 className="mt-2 font-headline text-headline-lg-mobile text-light-on-primary text-balance md:text-headline-lg">
                Menemukan kendala parkir? Laporkan dengan bukti yang jelas.
              </h2>
              <p className="mt-2 font-body text-body-md text-light-on-primary-container">
                Setiap laporan memperoleh nomor tiket, riwayat status, dan penanganan oleh petugas
                yang ditugaskan.
              </p>
            </div>
            <Button to="/report" variant="gold" size="lg" iconRight="arrow_forward">
              Buat Laporan
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}