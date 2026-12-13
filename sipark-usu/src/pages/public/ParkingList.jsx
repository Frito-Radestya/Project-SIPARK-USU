import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCollection } from '../../hooks/useData'
import {
  formatNumber,
  getParkingStatus,
  occupancyPercent,
  remainingSlots,
  sumBy,
  timeAgo,
} from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  DataModeNotice,
  EmptyState,
  Icon,
  LoadingState,
  PageHeader,
  ParkingStatusBadge,
  SearchInput,
  Select,
  SmartImage,
  StatCard,
} from '../../components/ui'

export default function ParkingList() {
  const { data: locations, loading } = useCollection('parking_locations')
  const [search, setSearch] = useState('')
  const [area, setArea] = useState('semua')
  const [vehicle, setVehicle] = useState('semua')
  const [status, setStatus] = useState('semua')
  const [sort, setSort] = useState('relevan')

  const areas = useMemo(
    () => [...new Set(locations.map((item) => item.areaName))].sort((a, b) => a.localeCompare(b)),
    [locations],
  )

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    const items = locations.filter((location) => {
      if (location.operationalStatus === 'nonaktif') return false
      if (term) {
        const haystack = `${location.name} ${location.areaName} ${location.description}`.toLowerCase()
        if (!haystack.includes(term)) return false
      }
      if (area !== 'semua' && location.areaName !== area) return false
      if (vehicle !== 'semua' && !location.vehicleTypes.includes(vehicle)) return false
      if (status !== 'semua') {
        const label = getParkingStatus(location).label.toLowerCase()
        if (status === 'tersedia' && label !== 'tersedia') return false
        if (status === 'padat' && label !== 'padat') return false
        if (status === 'penuh' && label !== 'penuh') return false
        if (status === 'tutup' && label !== 'tutup') return false
      }
      return true
    })

    return items.sort((a, b) => {
      if (sort === 'kapasitas') return b.capacity - a.capacity
      if (sort === 'sisa') return remainingSlots(b) - remainingSlots(a)
      if (sort === 'nama') return a.name.localeCompare(b.name)
      return occupancyPercent(a) - occupancyPercent(b)
    })
  }, [locations, search, area, vehicle, status, sort])

  const totalCapacity = sumBy(locations, (item) => item.capacity)
  const totalOccupied = sumBy(locations, (item) => item.occupiedCount)
  const totalAvailable = Math.max(0, totalCapacity - totalOccupied)
  const fullCount = locations.filter((item) => getParkingStatus(item).label === 'Penuh').length

  return (
    <div className="bg-light-surface-container-low pb-section">
      <div className="border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto max-w-7xl px-page-margin py-10">
          <PageHeader
            eyebrow="Informasi Parkir"
            title="Direktori Lokasi Parkir Kampus"
            description="Cari lokasi parkir berdasarkan nama, area, jenis kendaraan, dan status kepadatan. Setiap lokasi menampilkan waktu pembaruan terakhir."
            breadcrumb={[{ label: 'Beranda', to: '/' }, { label: 'Informasi Parkir' }]}
          />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-page-margin">
        <div className="-mt-0 grid grid-cols-1 gap-4 py-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Lokasi Terdaftar" value={formatNumber(locations.length)} icon="pin_drop" />
          <StatCard label="Total Kapasitas" value={formatNumber(totalCapacity)} icon="local_parking" />
          <StatCard label="Terisi" value={formatNumber(totalOccupied)} icon="directions_car" />
          <StatCard
            label="Tersedia"
            value={`${formatNumber(totalAvailable)} slot`}
            icon="check_circle"
            tone={fullCount > 0 ? 'warning' : 'success'}
            hint={fullCount > 0 ? `${fullCount} lokasi penuh` : 'Semua lokasi memiliki sisa slot'}
          />
        </div>

        <Card className="mb-6 p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Cari nama atau area parkir…"
              className="lg:col-span-2"
            />
            <Select value={area} onChange={(event) => setArea(event.target.value)} aria-label="Filter area">
              <option value="semua">Semua area</option>
              {areas.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </Select>
            <Select value={vehicle} onChange={(event) => setVehicle(event.target.value)} aria-label="Filter jenis kendaraan">
              <option value="semua">Semua kendaraan</option>
              <option value="motor">Motor</option>
              <option value="mobil">Mobil</option>
              <option value="bus">Bus / besar</option>
            </Select>
            <Select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter status">
              <option value="semua">Semua status</option>
              <option value="tersedia">Tersedia</option>
              <option value="padat">Padat</option>
              <option value="penuh">Penuh</option>
              <option value="tutup">Tutup</option>
            </Select>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant pt-3">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Menampilkan <span className="font-semibold text-light-on-surface">{filtered.length}</span> dari {locations.length} lokasi
            </p>
            <div className="flex items-center gap-2">
              <span className="font-body text-body-sm text-light-on-surface-variant">Urutkan:</span>
              <Select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                aria-label="Urutkan lokasi"
                className="w-auto py-1.5 text-body-sm"
              >
                <option value="relevan">Paling tersedia</option>
                <option value="sisa">Sisa slot terbanyak</option>
                <option value="kapasitas">Kapasitas terbesar</option>
                <option value="nama">Nama A–Z</option>
              </Select>
            </div>
          </div>
        </Card>

        <DataModeNotice className="mb-6" />

        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <Card>
            <EmptyState
              icon="search_off"
              title="Tidak ada lokasi yang sesuai"
              description="Coba ubah kata kunci atau filter yang digunakan."
              action={
                <Button
                  variant="outline"
                  icon="restart_alt"
                  onClick={() => {
                    setSearch('')
                    setArea('semua')
                    setVehicle('semua')
                    setStatus('semua')
                  }}
                >
                  Reset filter
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((location) => {
              const statusMeta = getParkingStatus(location)
              const percent = occupancyPercent(location)
              return (
                <Card key={location.id} className="flex flex-col overflow-hidden" interactive>
                  <div className="relative h-40 w-full bg-light-surface-container">
                    <SmartImage
                      src={location.imageUrl}
                      alt={location.name}
                      className="h-full w-full object-cover"
                      icon="local_parking"
                    />
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      <ParkingStatusBadge location={location} />
                      <Badge tone={location.verified ? 'success' : 'warning'}>
                        {location.verified ? 'Teridentifikasi' : 'Perlu verifikasi'}
                      </Badge>
                    </div>
                    <div className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-light-primary/90 text-light-on-primary">
                      <Icon name={location.vehicleTypes.includes('mobil') ? 'directions_car' : 'two_wheeler'} className="text-title-md" />
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div>
                      <Link to={`/parking/${location.id}`} className="font-title text-title-md text-light-on-surface hover:text-light-primary">
                        {location.name}
                      </Link>
                      <p className="mt-0.5 line-clamp-1 font-body text-body-sm text-light-on-surface-variant">
                        {location.areaName}
                      </p>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between font-body text-body-sm">
                        <span className="text-light-on-surface-variant">Okupansi</span>
                        <span className="font-mono text-mono-md tabular-nums text-light-on-surface">{percent}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-light-surface-container">
                        <div
                          className={`h-full rounded-full ${
                            statusMeta.tone === 'error' ? 'bg-light-error' : statusMeta.tone === 'warning' ? 'bg-warning' : 'bg-success'
                          }`}
                          style={{ width: `${Math.min(100, percent)}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between font-body text-body-sm">
                        <span className="tabular-nums text-light-on-surface-variant">
                          {formatNumber(location.occupiedCount)} / {formatNumber(location.capacity)}
                        </span>
                        <span className="font-semibold tabular-nums text-light-primary">
                          Sisa {formatNumber(remainingSlots(location))}
                        </span>
                      </div>
                    </div>

                    <div className="mt-auto flex items-center justify-between border-t border-light-outline-variant pt-3">
                      <span className="inline-flex items-center gap-1 font-body text-body-sm text-light-on-surface-variant">
                        <Icon name="schedule" className="text-[1.1em]" />
                        {timeAgo(location.lastUpdatedAt)}
                      </span>
                      <Link to={`/parking/${location.id}`} className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline">
                        Detail
                        <Icon name="arrow_forward" className="text-[1.1em]" />
                      </Link>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-md border border-light-outline-variant bg-light-surface p-4">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Butuh tampilan spasial? Buka peta kampus untuk melihat sebaran lokasi dan gerbang akses.
          </p>
          <Button to="/map" variant="outline" icon="map">
            Buka Peta Kampus
          </Button>
        </div>
      </div>
    </div>
  )
}
