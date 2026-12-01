import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useCollection } from '../../hooks/useData'
import { PARKING_STATUS } from '../../lib/constants'
import { formatNumber, getParkingStatus, isStale, occupancyPercent, remainingSlots, timeAgo, vehicleTypeLabel } from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DataModeNotice,
  EmptyState,
  LoadingState,
  PageHeader,
  ParkingStatusBadge,
  ProgressBar,
  SearchInput,
  Select,
  StatCard,
  Tabs,
} from '../../components/ui'

export default function MyParking() {
  const { user } = useAuth()
  const { data: locations, loading } = useCollection('parking_locations')
  const { data: updates } = useCollection('parking_updates')

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('semua')

  const myLocations = useMemo(
    () =>
      locations.filter(
        (location) =>
          location.assignedOfficerId === user?.id ||
          (user?.assignedLocationIds || []).includes(location.id),
      ),
    [locations, user],
  )

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return myLocations.filter((location) => {
      if (status !== 'semua' && getParkingStatus(location).label.toLowerCase() !== PARKING_STATUS[status].label.toLowerCase()) {
        return false
      }
      if (!keyword) return true
      return `${location.name} ${location.areaName}`.toLowerCase().includes(keyword)
    })
  }, [myLocations, search, status])

  const totalCapacity = myLocations.reduce((total, item) => total + Number(item.capacity || 0), 0)
  const totalOccupied = myLocations.reduce((total, item) => total + Number(item.occupiedCount || 0), 0)
  const staleCount = myLocations.filter((location) => isStale(location.lastUpdatedAt, 6)).length

  function lastUpdateFor(locationId) {
    return updates
      .filter((item) => item.parkingLocationId === locationId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0]
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Lokasi Parkir Saya"
        title="Lokasi yang Saya Awasi"
        description="Daftar lokasi parkir yang ditugaskan kepada Anda beserta kapasitas dan pembaruan terakhir."
        breadcrumb={[{ label: 'Dashboard Petugas', to: '/officer/dashboard' }, { label: 'Lokasi Parkir' }]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Lokasi" value={formatNumber(myLocations.length)} icon="local_parking" />
        <StatCard
          label="Total Kapasitas"
          value={formatNumber(totalCapacity)}
          icon="grid_view"
          hint={`${formatNumber(totalOccupied)} terisi`}
        />
        <StatCard
          label="Okupansi"
          value={`${totalCapacity ? Math.round((totalOccupied / totalCapacity) * 100) : 0}%`}
          icon="speed"
          tone={totalCapacity && totalOccupied / totalCapacity >= 0.9 ? 'warning' : 'success'}
        />
        <StatCard
          label="Perlu Pembaruan"
          value={formatNumber(staleCount)}
          icon="schedule"
          tone={staleCount ? 'warning' : 'neutral'}
          hint="Belum diperbarui > 6 jam"
        />
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_220px]">
          <SearchInput value={search} onChange={setSearch} placeholder="Cari nama lokasi atau area…" />
          <Select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter status lokasi">
            <option value="semua">Semua status</option>
            {Object.entries(PARKING_STATUS).map(([value, meta]) => (
              <option key={value} value={value}>{meta.label}</option>
            ))}
          </Select>
        </div>
        <Tabs
          className="mt-3"
          active={status}
          onChange={setStatus}
          tabs={[
            { value: 'semua', label: 'Semua', count: myLocations.length },
            ...Object.entries(PARKING_STATUS).map(([value, meta]) => ({
              value,
              label: meta.label,
              count: myLocations.filter(
                (location) => getParkingStatus(location).label.toLowerCase() === meta.label.toLowerCase(),
              ).length,
            })),
          ]}
        />
      </Card>

      {loading ? (
        <Card><LoadingState /></Card>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon="local_parking"
            title={myLocations.length ? 'Tidak ada lokasi yang cocok' : 'Belum ada lokasi tugas'}
            description={
              myLocations.length
                ? 'Ubah kata kunci atau filter status untuk melihat lokasi lain.'
                : 'Hubungi administrator parkir untuk mendapatkan penugasan lokasi.'
            }
            action={
              myLocations.length ? (
                <Button variant="outline" icon="filter_alt_off" onClick={() => { setSearch(''); setStatus('semua') }}>
                  Reset filter
                </Button>
              ) : null
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((location) => {
            const lastUpdate = lastUpdateFor(location.id)
            const stale = isStale(location.lastUpdatedAt, 6)
            return (
              <Card key={location.id} className="flex flex-col gap-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/officer/parking/${location.id}`}
                      className="font-headline text-headline-sm text-light-on-surface hover:text-light-primary"
                    >
                      {location.name}
                    </Link>
                    <p className="font-body text-body-sm text-light-on-surface-variant">{location.areaName}</p>
                  </div>
                  <ParkingStatusBadge location={location} />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="neutral" icon="two_wheeler">{vehicleTypeLabel(location.vehicleTypes)}</Badge>
                  <Badge tone="neutral" icon="schedule">{location.openingHours}</Badge>
                  {stale && <Badge tone="warning" icon="update">Perlu pembaruan</Badge>}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {formatNumber(location.occupiedCount)} dari {formatNumber(location.capacity)} slot terisi
                    </p>
                    <span className="font-mono text-mono-md tabular-nums text-light-on-surface">
                      {occupancyPercent(location)}%
                    </span>
                  </div>
                  <ProgressBar
                    value={occupancyPercent(location)}
                    tone={occupancyPercent(location) >= 100 ? 'error' : occupancyPercent(location) >= 80 ? 'warning' : 'success'}
                    className="mt-1.5"
                  />
                  <p className="mt-1 font-body text-body-sm text-light-outline">
                    Sisa {formatNumber(remainingSlots(location))} slot
                  </p>
                </div>

                <div className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2">
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Pembaruan terakhir: {timeAgo(location.lastUpdatedAt)}
                    {lastUpdate ? ` oleh ${lastUpdate.officerName}` : ''}
                  </p>
                  {lastUpdate?.notes && (
                    <p className="font-body text-body-sm text-light-on-surface">“{lastUpdate.notes}”</p>
                  )}
                </div>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-light-outline-variant pt-3">
                  <Button to={`/officer/parking/${location.id}`} variant="ghost" size="sm" icon="visibility">
                    Detail
                  </Button>
                  <Button to={`/officer/parking/${location.id}/update`} size="sm" icon="edit">
                    Perbarui Kapasitas
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Card className="p-5">
        <CardHeader
          title="Ketentuan pembaruan kapasitas"
          description="Agar data tetap dapat dipercaya pengguna."
        />
        <ul className="mt-3 grid grid-cols-1 gap-2 font-body text-body-sm text-light-on-surface-variant sm:grid-cols-2">
          <li>• Perbarui kapasitas saat kondisi lapangan berubah signifikan.</li>
          <li>• Sertakan catatan singkat bila area penuh atau ditutup.</li>
          <li>• Jangan memasukkan angka perkiraan tanpa dasar pengamatan.</li>
          <li>• Setiap pembaruan dicatat pada riwayat dan activity log.</li>
        </ul>
      </Card>

      <DataModeNotice />
    </div>
  )
}
