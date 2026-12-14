import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCollection } from '../../hooks/useData'
import { formatNumber, getParkingStatus, remainingSlots } from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  Checkbox,
  DataModeNotice,
  EmptyState,
  Icon,
  LoadingState,
  PageHeader,
  ParkingStatusBadge,
  SearchInput,
  Select,
} from '../../components/ui'
import MapView from '../../components/map/MapView'

const LAYERS = [
  { value: 'parking', label: 'Lokasi parkir', icon: 'local_parking' },
  { value: 'temporary', label: 'Parkir sementara', icon: 'car_rental' },
  { value: 'gerbang', label: 'Gerbang', icon: 'door_front' },
  { value: 'gedung', label: 'Gedung', icon: 'apartment' },
  { value: 'fasilitas', label: 'Fasilitas', icon: 'storefront' },
]

export default function MapPage() {
  const { data: locations, loading } = useCollection('parking_locations')
  const { data: features } = useCollection('campus_features')
  const { data: temporaryParking } = useCollection('temporary_parking')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('semua')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [layers, setLayers] = useState(LAYERS.map((item) => item.value))
  const [selectedId, setSelectedId] = useState(null)

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return locations.filter((location) => {
      if (term && !`${location.name} ${location.areaName} ${location.plusCode || ''}`.toLowerCase().includes(term)) return false
      if (status !== 'semua' && getParkingStatus(location).label.toLowerCase() !== status) return false
      if (verifiedOnly && !location.verified) return false
      return true
    })
  }, [locations, search, status, verifiedOnly])

  function toggleLayer(value) {
    setLayers((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    )
  }

  return (
    <div className="bg-light-surface-container-low pb-section">
      <div className="border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto max-w-7xl px-page-margin py-10">
          <PageHeader
            eyebrow="Peta Kampus"
            title="Peta Digital Parkir USU"
            description="Jelajahi sebaran lokasi parkir, gerbang akses, gedung, fasilitas, dan area parkir sementara. Pilih marker untuk melihat informasi ringkas."
            breadcrumb={[{ label: 'Beranda', to: '/' }, { label: 'Peta Kampus' }]}
            actions={
              <Button to="/parking" variant="outline" icon="list">
                Tampilan Daftar
              </Button>
            }
          />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-page-margin py-6">
        <DataModeNotice className="mb-4" />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant p-4">
                <div className="flex flex-wrap gap-3">
                  {LAYERS.map((layer) => (
                    <Checkbox
                      key={layer.value}
                      label={layer.label}
                      checked={layers.includes(layer.value)}
                      onChange={() => toggleLayer(layer.value)}
                    />
                  ))}
                </div>
                <span className="font-mono text-mono-md tabular-nums text-light-on-surface-variant">
                  {filtered.length} marker
                </span>
              </div>

              {loading ? (
                <LoadingState />
              ) : (
                <MapView
                  locations={filtered}
                  features={features}
                  temporaryParking={temporaryParking}
                  layers={layers}
                  selectedId={selectedId}
                  height={560}
                  mobileHeight={360}
                  zoom={15}
                  rounded={false}
                  showLegend
                />
              )}
            </Card>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded border border-light-outline-variant bg-light-surface p-3 font-body text-body-sm text-light-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="info" className="text-title-md text-light-primary" />
                Peta menggunakan OpenStreetMap. Geometri dan koordinat masih berupa data demonstrasi.
              </span>
              <Link to="/education/mengenal-parkir-sementara-dan-fungsinya" className="font-label text-label-sm text-light-primary hover:underline">
                Pelajari parkir sementara
              </Link>
            </div>
          </div>

          <aside className="flex flex-col gap-4 lg:col-span-4">
            <Card className="p-4">
              <h2 className="font-headline text-headline-sm text-light-on-surface">Cari lokasi</h2>
              <div className="mt-3 flex flex-col gap-2">
                <SearchInput value={search} onChange={setSearch} placeholder="Nama atau area parkir…" />
                <Select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter status parkir">
                  <option value="semua">Semua status</option>
                  <option value="tersedia">Tersedia</option>
                  <option value="padat">Padat</option>
                  <option value="penuh">Penuh</option>
                  <option value="tutup">Tutup</option>
                </Select>
                <Checkbox
                  label="Hanya titik teridentifikasi (terbukti)"
                  checked={verifiedOnly}
                  onChange={() => setVerifiedOnly((v) => !v)}
                />
              </div>
            </Card>

            <Card className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-light-outline-variant px-4 py-3">
                <h2 className="font-headline text-headline-sm text-light-on-surface">Daftar lokasi</h2>
                <Badge tone="info">{filtered.length}</Badge>
              </div>
              <div className="max-h-[360px] divide-y divide-light-outline-variant overflow-y-auto lg:max-h-[520px]">
                {filtered.length === 0 ? (
                  <EmptyState
                    icon="search_off"
                    title="Tidak ada lokasi"
                    description="Ubah pencarian atau filter status."
                  />
                ) : (
                  filtered.map((location) => (
                    <button
                      key={location.id}
                      type="button"
                      onClick={() => setSelectedId(location.id)}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-light-surface-container-low ${
                        selectedId === location.id ? 'bg-light-surface-container-low' : ''
                      }`}
                    >
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-light-surface-container text-light-primary">
                        <Icon name={location.vehicleTypes.includes('mobil') ? 'directions_car' : 'two_wheeler'} className="text-title-md" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="font-title text-title-md text-light-on-surface">{location.name}</span>
                          <ParkingStatusBadge location={location} />
                        </span>
                        <span className="mt-0.5 block truncate font-body text-body-sm text-light-on-surface-variant">
                          {location.areaName}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-1.5">
                          <Badge tone={location.verified ? 'success' : 'warning'}>
                            {location.verified ? 'Teridentifikasi' : 'Perlu verifikasi'}
                          </Badge>
                          {location.plusCode && (
                            <span className="font-mono text-[11px] text-light-primary">{location.plusCode}</span>
                          )}
                        </span>
                        <span className="mt-1 flex items-center justify-between font-body text-body-sm">
                          <span className="tabular-nums text-light-on-surface-variant">
                            Sisa {formatNumber(remainingSlots(location))} dari {formatNumber(location.capacity)}
                          </span>
                          <Link
                            to={`/parking/${location.id}`}
                            className="font-label text-label-sm text-light-primary hover:underline"
                            onClick={(event) => event.stopPropagation()}
                          >
                            Detail
                          </Link>
                        </span>
                      </span>
                    </button>
                  ))
                )}
              </div>
            </Card>

            <div className="rounded-md border border-light-outline-variant bg-light-surface p-4">
              <h2 className="font-label text-label-lg text-light-on-surface">Parkir sementara aktif</h2>
              <ul className="mt-2 space-y-2">
                {temporaryParking
                  .filter((area) => area.operationalStatus === 'aktif' || area.operationalStatus === 'akan_datang')
                  .map((area) => (
                    <li key={area.id} className="flex items-start gap-2 font-body text-body-sm">
                      <Icon name="car_rental" className="mt-0.5 text-title-md text-gold-accent" />
                      <div>
                        <p className="font-label text-label-sm text-light-on-surface">{area.name}</p>
                        <p className="text-light-on-surface-variant">
                          {formatNumber(area.motorcycleCapacity)} motor • {formatNumber(area.carCapacity)} mobil
                        </p>
                      </div>
                    </li>
                  ))}
                {temporaryParking.filter((area) => area.operationalStatus === 'aktif' || area.operationalStatus === 'akan_datang').length === 0 && (
                  <li className="font-body text-body-sm text-light-on-surface-variant">Belum ada area sementara.</li>
                )}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
