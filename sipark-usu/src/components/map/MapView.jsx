import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import L from 'leaflet'
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { CAMPUS_CENTER } from '../../lib/constants'
import { cn, formatNumber, getParkingStatus, occupancyPercent } from '../../lib/utils'
import { Badge, Icon, ParkingStatusBadge } from '../ui'

const STATUS_COLORS = {
  tersedia: '#15803D',
  padat: '#B45309',
  penuh: '#BA1A1A',
  tutup: '#717973',
}

const FEATURE_STYLES = {
  gerbang: { color: '#3B6752', icon: 'door_front' },
  gedung: { color: '#13412E', icon: 'apartment' },
  fasilitas: { color: '#717973', icon: 'local_convenience_store' },
}

function makeMarkerIcon(color, icon) {
  return L.divIcon({
    className: '',
    html: `<div class="sipark-marker" style="background:${color}"><span class="material-symbols-outlined" style="font-size:16px">${icon}</span></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  })
}

function MapFocus({ center, zoom }) {
  const map = useMap()
  useEffect(() => {
    if (center) map.flyTo([center.lat, center.lng], zoom || map.getZoom(), { duration: 0.8 })
  }, [center, zoom, map])
  return null
}

export default function MapView({
  locations = [],
  features = [],
  temporaryParking = [],
  center,
  zoom = 16,
  height = 460,
  mobileHeight,
  selectedId,
  layers = ['parking', 'temporary', 'gerbang', 'gedung', 'fasilitas'],
  showLegend = true,
  className,
  rounded = true,
  linkBase = '/parking',
}) {
  const selected = locations.find((item) => item.id === selectedId)
  const desktopH = typeof height === 'number' ? `${height}px` : height
  const mobileH =
    mobileHeight !== undefined
      ? typeof mobileHeight === 'number'
        ? `${mobileHeight}px`
        : mobileHeight
      : typeof height === 'number'
        ? `${Math.min(height, 340)}px`
        : '320px'

  const visibleFeatures = useMemo(
    () => features.filter((item) => layers.includes(item.featureType)),
    [features, layers],
  )

  return (
    <div
      className={cn(
        'sipark-map-box relative isolate z-0 overflow-hidden border border-light-outline-variant bg-light-surface-container-low',
        rounded && 'rounded-lg',
        className,
      )}
      style={{ '--map-h-mobile': mobileH, '--map-h-desktop': desktopH }}
    >
      <MapContainer
        center={center ? [center.lat, center.lng] : [CAMPUS_CENTER.lat, CAMPUS_CENTER.lng]}
        zoom={zoom}
        scrollWheelZoom
        style={{ height: '100%', width: '100%', zIndex: 0 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {selected && <MapFocus center={selected.geometry} zoom={17} />}

        {layers.includes('parking') &&
          locations.map((location) => {
            if (!location.geometry) return null
            const status = getParkingStatus(location)
            return (
              <Marker
                key={location.id}
                position={[location.geometry.lat, location.geometry.lng]}
                icon={makeMarkerIcon(STATUS_COLORS[status.label.toLowerCase()] || '#13412E', 'local_parking')}
              >
                <Popup>
                  <div className="min-w-[170px] max-w-[240px] sm:min-w-[200px] sm:max-w-[280px]">
                    <p className="font-title text-title-md font-semibold text-light-on-surface">{location.name}</p>
                    <p className="mt-0.5 text-light-on-surface-variant">{location.areaName}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <ParkingStatusBadge location={location} />
                      <Badge tone={location.verified ? 'success' : 'warning'}>
                        {location.verified ? 'Teridentifikasi' : 'Perlu verifikasi'}
                      </Badge>
                    </div>
                    {location.plusCode && (
                      <p className="mt-1.5 font-mono text-[11px] text-light-primary">
                        Plus Code: {location.plusCode}
                      </p>
                    )}
                    <div className="mt-2 grid grid-cols-2 gap-1 border-t border-light-outline-variant pt-2 tabular-nums">
                      <span className="text-light-on-surface-variant">Kapasitas</span>
                      <span className="text-right font-medium">{formatNumber(location.capacity)}</span>
                      <span className="text-light-on-surface-variant">Terisi</span>
                      <span className="text-right font-medium">{formatNumber(location.occupiedCount)}</span>
                      <span className="text-light-on-surface-variant">Okupansi</span>
                      <span className="text-right font-medium">{occupancyPercent(location)}%</span>
                    </div>
                    <Link
                      to={`${linkBase}/${location.id}`}
                      className="mt-2 inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline"
                    >
                      Lihat detail
                      <span className="material-symbols-outlined" style={{ fontSize: 14 }}>arrow_forward</span>
                    </Link>
                  </div>
                </Popup>
              </Marker>
            )
          })}

        {layers.includes('temporary') &&
          temporaryParking.map((area) => {
            if (!area.geometry) return null
            const active = area.operationalStatus === 'aktif' || area.operationalStatus === 'akan_datang'
            return (
              <Circle
                key={area.id}
                center={[area.geometry.lat, area.geometry.lng]}
                radius={55}
                pathOptions={{
                  color: '#E5B342',
                  fillColor: '#E5B342',
                  fillOpacity: active ? 0.35 : 0.15,
                  weight: 2,
                  dashArray: '6 4',
                }}
              >
                <Popup>
                  <div className="min-w-[190px]">
                    <p className="font-title text-title-md font-semibold text-light-on-surface">{area.name}</p>
                    <p className="mt-0.5 text-light-on-surface-variant">Parkir sementara</p>
                    <div className="mt-2">
                      <Badge tone={active ? 'gold' : 'neutral'}>
                        {area.operationalStatus === 'aktif' ? 'Aktif' : area.operationalStatus === 'akan_datang' ? 'Akan datang' : 'Selesai'}
                      </Badge>
                    </div>
                    <p className="mt-2 tabular-nums">
                      Motor: {formatNumber(area.motorcycleCapacity)} • Mobil: {formatNumber(area.carCapacity)}
                    </p>
                  </div>
                </Popup>
              </Circle>
            )
          })}

        {visibleFeatures.map((feature) => {
          const style = FEATURE_STYLES[feature.featureType] || FEATURE_STYLES.fasilitas
          return (
            <Marker
              key={feature.id}
              position={[feature.geometry.lat, feature.geometry.lng]}
              icon={makeMarkerIcon(style.color, style.icon)}
            >
              <Popup>
                <div className="min-w-[170px] max-w-[240px] sm:min-w-[190px] sm:max-w-[280px]">
                  <p className="font-title text-title-md font-semibold text-light-on-surface">{feature.name}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge tone="neutral" className="capitalize">
                      {feature.featureType === 'gerbang' && feature.gateCategory === 'alternatif'
                        ? 'Akses Alternatif'
                        : feature.featureType === 'gerbang'
                          ? 'Gerbang Utama'
                          : feature.featureType}
                    </Badge>
                    {feature.coordinateStatus === 'needs_verification' && (
                      <Badge tone="warning">Perlu verifikasi</Badge>
                    )}
                  </div>
                  {feature.accessType && (
                    <p className="mt-1 font-medium text-light-primary">{feature.accessType}</p>
                  )}
                  {feature.description && <p className="mt-1 text-light-on-surface-variant">{feature.description}</p>}
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>

      {showLegend && (
        <div className="pointer-events-none absolute bottom-2 left-2 z-[400] max-w-[calc(100%-1rem)] rounded-md border border-light-outline-variant bg-light-surface/95 p-2 shadow-card sm:bottom-3 sm:left-3 sm:p-3">
          <p className="font-label text-[10px] uppercase tracking-wide text-light-on-surface-variant sm:text-label-sm">Legenda</p>
          <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 font-body text-[11px] sm:mt-1.5 sm:gap-x-4 sm:gap-y-1 sm:text-body-sm">
            {[
              ['#15803D', 'Tersedia'],
              ['#B45309', 'Padat'],
              ['#BA1A1A', 'Penuh'],
              ['#717973', 'Tutup'],
              ['#E5B342', 'Sementara'],
              ['#3B6752', 'Gerbang'],
            ].map(([color, label]) => (
              <span key={label} className="inline-flex items-center gap-1.5 text-light-on-surface">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                {label}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-3 right-3 z-[400] hidden items-center gap-1.5 rounded bg-light-surface/90 px-2 py-1 font-body text-body-sm text-light-on-surface-variant shadow-sm sm:flex">
        <Icon name="info" className="text-body-md text-light-primary" />
        Geometri prototipe — verifikasi lapangan diperlukan
      </div>
    </div>
  )
}
