import { useMemo, useState } from 'react'
import { Circle, MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
import { CAMPUS_CENTER } from '../../lib/constants'
import { logActivity, updateDocById } from '../../lib/store'
import { cn, formatNumber } from '../../lib/utils'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  Checkbox,
  DataModeNotice,
  Icon,
  Input,
  LoadingState,
  PageHeader,
  SearchInput,
} from '../../components/ui'

const STATUS_COLORS = {
  tersedia: '#15803D',
  padat: '#B45309',
  penuh: '#BA1A1A',
  tutup: '#717973',
}

const FEATURE_COLORS = {
  gerbang: '#3B6752',
  gedung: '#13412E',
  fasilitas: '#717973',
}

function makeIcon(color, glyph) {
  return L.divIcon({
    className: '',
    html: `<div class="sipark-marker" style="background:${color}"><span class="material-symbols-outlined" style="font-size:16px">${glyph}</span></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  })
}

function ClickCatcher({ onPick }) {
  useMapEvents({
    click(event) {
      onPick({ lat: Number(event.latlng.lat.toFixed(6)), lng: Number(event.latlng.lng.toFixed(6)) })
    },
  })
  return null
}

export default function MapManager() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: locations, loading, reload: reloadLocations } = useCollection('parking_locations')
  const { data: features, reload: reloadFeatures } = useCollection('campus_features')
  const { data: temporary, reload: reloadTemporary } = useCollection('temporary_parking')

  const [layers, setLayers] = useState({ parking: true, temporary: true, gerbang: true, gedung: true, fasilitas: true })
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)

  const items = useMemo(() => {
    const list = [
      ...locations.map((item) => ({ type: 'parking', id: item.id, name: item.name, subtitle: item.areaName, geometry: item.geometry })),
      ...temporary.map((item) => ({ type: 'temporary', id: item.id, name: item.name, subtitle: 'Parkir sementara', geometry: item.geometry })),
      ...features.map((item) => ({
        type: 'feature',
        id: item.id,
        name: item.name,
        subtitle: item.featureType,
        featureType: item.featureType,
        geometry: item.geometry,
      })),
    ]
    const keyword = search.trim().toLowerCase()
    return keyword ? list.filter((item) => `${item.name} ${item.subtitle}`.toLowerCase().includes(keyword)) : list
  }, [locations, temporary, features, search])

  const selectedItem = items.find((item) => item.id === selected?.id && item.type === selected?.type)
  const activeCoordinate = draft || selectedItem?.geometry || CAMPUS_CENTER

  function selectItem(item) {
    setSelected({ id: item.id, type: item.type })
    setDraft(item.geometry ? { ...item.geometry } : null)
  }

  async function handleSave() {
    if (!selected || !draft) return
    setSaving(true)
    try {
      const collectionName =
        selected.type === 'parking'
          ? 'parking_locations'
          : selected.type === 'temporary'
            ? 'temporary_parking'
            : 'campus_features'
      await updateDocById(collectionName, selected.id, { geometry: draft })
      await logActivity({
        actor: user,
        action: `Memperbarui koordinat ${selectedItem?.name || selected.id}`,
        entityType: collectionName,
        entityId: selected.id,
        metadata: { lat: draft.lat, lng: draft.lng },
      })
      toast('Koordinat berhasil disimpan.', 'success')
      if (selected.type === 'parking') await reloadLocations()
      if (selected.type === 'temporary') await reloadTemporary()
      if (selected.type === 'feature') await reloadFeatures()
    } catch (error) {
      console.error(error)
      toast('Koordinat gagal disimpan.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <Card><LoadingState label="Memuat peta kampus…" /></Card>
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Manajemen Peta"
        title="Editor Peta Kampus"
        description="Pilih objek pada daftar, lalu klik peta untuk memindahkan koordinatnya. Perubahan disimpan setelah menekan tombol simpan."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Peta Kampus' }]}
        actions={
          <Button to="/map" variant="outline" icon="open_in_new">
            Lihat Peta Publik
          </Button>
        }
      />

      <Alert tone="info" title="Cara kerja editor">
        Klik salah satu objek di panel kiri, klik titik baru pada peta, lalu simpan. Prototipe ini
        mengedit titik pusat (marker) objek, belum mendukung penggambaran polygon area secara penuh.
      </Alert>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="flex flex-col gap-4 xl:col-span-4">
          <Card className="p-4">
            <SearchInput value={search} onChange={setSearch} placeholder="Cari lokasi atau fasilitas…" />
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
              {[
                ['parking', 'Parkir'],
                ['temporary', 'Sementara'],
                ['gerbang', 'Gerbang'],
                ['gedung', 'Gedung'],
                ['fasilitas', 'Fasilitas'],
              ].map(([key, label]) => (
                <Checkbox
                  key={key}
                  checked={layers[key]}
                  onChange={() => setLayers((current) => ({ ...current, [key]: !current[key] }))}
                  label={label}
                />
              ))}
            </div>
          </Card>

          <Card className="max-h-[520px] overflow-y-auto">
            <ul className="divide-y divide-light-outline-variant">
              {items
                .filter((item) =>
                  item.type === 'parking'
                    ? layers.parking
                    : item.type === 'temporary'
                      ? layers.temporary
                      : layers[item.featureType] !== false,
                )
                .map((item) => (
                  <li key={`${item.type}-${item.id}`}>
                    <button
                      type="button"
                      onClick={() => selectItem(item)}
                      className={cn(
                        'flex w-full items-center gap-2.5 px-4 py-2.5 text-left transition-colors',
                        selected?.id === item.id && selected?.type === item.type
                          ? 'bg-light-surface-container-low'
                          : 'hover:bg-light-surface-container-low',
                      )}
                    >
                      <Icon
                        name={
                          item.type === 'parking'
                            ? 'local_parking'
                            : item.type === 'temporary'
                              ? 'car_rental'
                              : item.featureType === 'gerbang'
                                ? 'door_front'
                                : item.featureType === 'gedung'
                                  ? 'apartment'
                                  : 'local_convenience_store'
                        }
                        className="text-title-md text-light-primary"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block line-clamp-2 font-label text-label-sm text-light-on-surface">{item.name}</span>
                        <span className="block line-clamp-2 font-body text-body-sm text-light-on-surface-variant">
                          {item.subtitle}
                        </span>
                      </span>
                      {item.geometry && (
                        <span className="font-mono text-[10px] text-light-outline">
                          {item.geometry.lat.toFixed(3)}, {item.geometry.lng.toFixed(3)}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
            </ul>
            {items.length === 0 && (
              <p className="p-4 font-body text-body-sm text-light-on-surface-variant">
                Tidak ada objek yang cocok dengan pencarian.
              </p>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4 xl:col-span-8">
          <Card className="overflow-hidden">
            <MapContainer
              center={[activeCoordinate.lat, activeCoordinate.lng]}
              zoom={16}
              scrollWheelZoom
              style={{ height: 460, width: '100%', zIndex: 0 }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <ClickCatcher onPick={(coordinate) => selected && setDraft(coordinate)} />

              {layers.parking &&
                locations.map((location) =>
                  location.geometry ? (
                    <Marker
                      key={location.id}
                      position={[location.geometry.lat, location.geometry.lng]}
                      icon={makeIcon(STATUS_COLORS[location.statusLabel] || '#13412E', 'local_parking')}
                      eventHandlers={{
                        click: () => {
                          setSelected({ id: location.id, type: 'parking' })
                          setDraft({ ...location.geometry })
                        },
                      }}
                    />
                  ) : null,
                )}

              {layers.temporary &&
                temporary.map((area) =>
                  area.geometry ? (
                    <Circle
                      key={area.id}
                      center={[area.geometry.lat, area.geometry.lng]}
                      radius={45}
                      pathOptions={{ color: '#E5B342', fillColor: '#E5B342', fillOpacity: 0.35, weight: 2, dashArray: '6 4' }}
                      eventHandlers={{
                        click: () => {
                          setSelected({ id: area.id, type: 'temporary' })
                          setDraft({ ...area.geometry })
                        },
                      }}
                    />
                  ) : null,
                )}

              {features.map((feature) => {
                if (!feature.geometry) return null
                if (layers[feature.featureType] === false) return null
                return (
                  <Marker
                    key={feature.id}
                    position={[feature.geometry.lat, feature.geometry.lng]}
                    icon={makeIcon(FEATURE_COLORS[feature.featureType] || '#717973', feature.featureType === 'gerbang' ? 'door_front' : feature.featureType === 'gedung' ? 'apartment' : 'local_convenience_store')}
                    eventHandlers={{
                      click: () => {
                        setSelected({ id: feature.id, type: 'feature' })
                        setDraft({ ...feature.geometry })
                      },
                    }}
                  />
                )
              })}

              {draft && (
                <Marker position={[draft.lat, draft.lng]} icon={makeIcon('#E5B342', 'my_location')} />
              )}
            </MapContainer>
          </Card>

          <Card className="p-5">
            <CardHeader
              title={selectedItem ? selectedItem.name : 'Belum ada objek dipilih'}
              description={selectedItem ? `${selectedItem.subtitle} • ${selectedItem.type}` : 'Pilih objek pada panel kiri untuk mulai mengedit koordinat.'}
            />
            {selectedItem && (
              <>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="coord-lat" className="font-label text-label-lg text-light-on-surface">Latitude</label>
                    <Input
                      id="coord-lat"
                      type="number"
                      step="0.000001"
                      className="mt-1.5"
                      value={draft?.lat ?? ''}
                      onChange={(event) => setDraft((current) => ({ ...(current || {}), lat: Number(event.target.value) }))}
                    />
                  </div>
                  <div>
                    <label htmlFor="coord-lng" className="font-label text-label-lg text-light-on-surface">Longitude</label>
                    <Input
                      id="coord-lng"
                      type="number"
                      step="0.000001"
                      className="mt-1.5"
                      value={draft?.lng ?? ''}
                      onChange={(event) => setDraft((current) => ({ ...(current || {}), lng: Number(event.target.value) }))}
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge tone="neutral" icon="my_location">
                    {draft ? `${draft.lat.toFixed(6)}, ${draft.lng.toFixed(6)}` : 'Koordinat belum tersedia'}
                  </Badge>
                  {draft && selectedItem.geometry && (
                    <Badge
                      tone={
                        draft.lat !== selectedItem.geometry.lat || draft.lng !== selectedItem.geometry.lng
                          ? 'warning'
                          : 'success'
                      }
                    >
                      {draft.lat !== selectedItem.geometry.lat || draft.lng !== selectedItem.geometry.lng
                        ? 'Koordinat berubah, belum disimpan'
                        : 'Sama dengan data tersimpan'}
                    </Badge>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-light-outline-variant pt-3">
                  <Button
                    variant="ghost"
                    icon="undo"
                    onClick={() => setDraft(selectedItem.geometry ? { ...selectedItem.geometry } : null)}
                    disabled={!selectedItem.geometry}
                  >
                    Kembalikan
                  </Button>
                  <Button icon="save" onClick={handleSave} loading={saving} disabled={!draft}>
                    Simpan Koordinat
                  </Button>
                </div>
              </>
            )}
          </Card>

          <Card className="p-5">
            <CardHeader title="Ringkasan layer" description="Jumlah objek yang tampil pada peta." />
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ['Lokasi parkir', locations.length],
                ['Parkir sementara', temporary.length],
                ['Gerbang', features.filter((item) => item.featureType === 'gerbang').length],
                ['Gedung & fasilitas', features.filter((item) => item.featureType !== 'gerbang').length],
              ].map(([label, count]) => (
                <div key={label} className="rounded border border-light-outline-variant bg-light-surface-container-low p-2.5">
                  <p className="font-body text-body-sm text-light-on-surface-variant">{label}</p>
                  <p className="font-headline text-headline-sm tabular-nums text-light-primary">{formatNumber(count)}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <DataModeNotice />
    </div>
  )
}
